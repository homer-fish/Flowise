import { z } from 'zod/v3'
import { DynamicStructuredTool } from '../OpenAPIToolkit/core'
import { secureFetch } from '../../../src/httpSecurity'

export const SEARCH_DESC = 'Search the live web using TinyFish Search API and return ranked results with titles, URLs, and snippets.'

export const FETCH_DESC =
    'Render one or more URLs (up to 10) in a real browser using TinyFish Fetch API and return clean Markdown, HTML, or JSON.'

export interface TinyFishSearchParams {
    apiKey: string
    name?: string
    description?: string
    maxResults?: number
    location?: string
    language?: string
    domainType?: string
}

export interface TinyFishFetchParams {
    apiKey: string
    name?: string
    description?: string
    format?: 'markdown' | 'html' | 'json'
    links?: boolean
    imageLinks?: boolean
    perUrlTimeoutMs?: number
}

const TinyFishSearchSchema = z.object({
    query: z.string().min(1).describe('The search query to run against the live web'),
    location: z.string().optional().describe('Optional two-letter country code for localized results, e.g. US'),
    language: z.string().optional().describe('Optional language code, e.g. en'),
    page: z.number().int().min(0).optional().describe('Optional zero-based results page')
})

const TinyFishFetchSchema = z.object({
    urls: z.array(z.string().url()).min(1).max(10).describe('List of 1 to 10 URLs to render in a real browser and extract content from'),
    format: z.enum(['markdown', 'html', 'json']).optional().describe('Output format for extracted page content')
})

export class TinyFishSearchTool extends DynamicStructuredTool {
    apiKey: string
    maxResults: number
    location?: string
    language?: string
    domainType?: string

    constructor(args: TinyFishSearchParams) {
        super({
            name: args.name || 'tinyfish_search',
            description: args.description || SEARCH_DESC,
            schema: TinyFishSearchSchema,
            baseUrl: 'https://api.search.tinyfish.ai/',
            method: 'GET',
            headers: { 'X-API-Key': args.apiKey }
        })
        this.apiKey = args.apiKey
        this.maxResults = args.maxResults ?? 5
        this.location = args.location
        this.language = args.language
        this.domainType = args.domainType
    }

    /** @ignore */
    async _call(arg: z.infer<typeof TinyFishSearchSchema>): Promise<string> {
        const url = new URL('https://api.search.tinyfish.ai/')
        url.searchParams.set('query', arg.query)

        const loc = arg.location || this.location
        const lang = arg.language || this.language
        if (loc) url.searchParams.set('location', loc)
        if (lang) url.searchParams.set('language', lang)
        if (this.domainType) url.searchParams.set('domain_type', this.domainType)
        if (arg.page !== undefined) url.searchParams.set('page', String(arg.page))

        const response = await secureFetch(url.toString(), {
            method: 'GET',
            headers: {
                'X-API-Key': this.apiKey,
                Accept: 'application/json'
            }
        })

        if (!response.ok) {
            const errText = await response.text().catch(() => '')
            throw new Error(`TinyFish Search API error (${response.status}): ${errText || response.statusText}`)
        }

        const data = (await response.json()) as {
            query?: string
            total_results?: number | null
            page?: number | null
            results?: Array<{ position?: number; site_name?: string | null; title?: string; snippet?: string | null; url?: string }>
        }

        const results = Array.isArray(data.results) ? data.results.slice(0, this.maxResults) : []
        return JSON.stringify({ ...data, results })
    }
}

export class TinyFishFetchTool extends DynamicStructuredTool {
    apiKey: string
    format: 'markdown' | 'html' | 'json'
    links: boolean
    imageLinks: boolean
    perUrlTimeoutMs?: number

    constructor(args: TinyFishFetchParams) {
        super({
            name: args.name || 'tinyfish_fetch',
            description: args.description || FETCH_DESC,
            schema: TinyFishFetchSchema,
            baseUrl: 'https://api.fetch.tinyfish.ai/',
            method: 'POST',
            headers: { 'X-API-Key': args.apiKey, 'Content-Type': 'application/json' }
        })
        this.apiKey = args.apiKey
        this.format = args.format ?? 'markdown'
        this.links = args.links ?? false
        this.imageLinks = args.imageLinks ?? false
        this.perUrlTimeoutMs = args.perUrlTimeoutMs
    }

    /** @ignore */
    async _call(arg: z.infer<typeof TinyFishFetchSchema>): Promise<string> {
        const body: Record<string, any> = {
            urls: arg.urls,
            format: arg.format || this.format,
            links: this.links,
            image_links: this.imageLinks
        }
        if (this.perUrlTimeoutMs !== undefined) {
            body.per_url_timeout_ms = this.perUrlTimeoutMs
        }

        const response = await secureFetch('https://api.fetch.tinyfish.ai/', {
            method: 'POST',
            headers: {
                'X-API-Key': this.apiKey,
                'Content-Type': 'application/json',
                Accept: 'application/json'
            },
            body: JSON.stringify(body)
        })

        if (!response.ok) {
            const errText = await response.text().catch(() => '')
            throw new Error(`TinyFish Fetch API error (${response.status}): ${errText || response.statusText}`)
        }

        const data = await response.json()
        return JSON.stringify(data)
    }
}
