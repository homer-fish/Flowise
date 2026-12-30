import { z } from 'zod/v3'
import { StructuredTool } from '@langchain/core/tools'

export const SEARCH_DESC =
    'Search the live web using TinyFish Search and return ranked results with titles, URLs, and snippets.'
export const FETCH_DESC =
    'Render one or more URLs (up to 10) in a real browser using TinyFish Fetch and return clean markdown, HTML, or JSON.'
export const AGENT_DESC =
    'Start a TinyFish Web Agent browser automation run to complete a multi-step goal on a website (clicking, forms, pagination, structured extraction) and return its run_id and status.'

export interface TinyFishSearchParams {
    apiKey: string
    description?: string
    numResults?: number
    location?: string
    language?: string
    domainType?: string
}

export interface TinyFishFetchParams {
    apiKey: string
    description?: string
    format?: 'markdown' | 'html' | 'json'
    includeLinks?: boolean
}

export interface TinyFishAgentParams {
    apiKey: string
    description?: string
    browserProfile?: 'lite' | 'stealth'
}

const searchSchema = z.object({
    query: z.string().min(1).describe('The search query to run against the live web.')
})

const fetchSchema = z.object({
    urls: z.array(z.string().min(1)).min(1).max(10).describe('List of 1 to 10 http:// or https:// URLs to fetch.')
})

const agentSchema = z.object({
    url: z.string().min(1).describe('Starting http:// or https:// URL for the browser agent.'),
    goal: z.string().min(1).describe('Plain-language instructions describing what to do on the site and what data to return.')
})

export class TinyFishSearchTool extends StructuredTool<typeof searchSchema> {
    name = 'tinyfish_search'
    description = SEARCH_DESC
    schema = searchSchema
    private apiKey: string
    private numResults?: number
    private location?: string
    private language?: string
    private domainType?: string

    constructor(params: TinyFishSearchParams) {
        super()
        this.apiKey = params.apiKey
        if (params.description) this.description = params.description
        this.numResults = params.numResults
        this.location = params.location
        this.language = params.language
        this.domainType = params.domainType
    }

    async _call(input: z.infer<typeof searchSchema>): Promise<string> {
        const qs = new URLSearchParams({ query: input.query })
        if (this.numResults) qs.set('num_results', String(this.numResults))
        if (this.location) qs.set('location', this.location)
        if (this.language) qs.set('language', this.language)
        if (this.domainType) qs.set('domain_type', this.domainType)

        const res = await fetch(`https://api.search.tinyfish.ai/?${qs.toString()}`, {
            method: 'GET',
            headers: {
                'X-API-Key': this.apiKey,
                Accept: 'application/json'
            }
        })
        const text = await res.text()
        if (!res.ok) {
            throw new Error(`TinyFish Search API error (${res.status}): ${text}`)
        }
        return text
    }
}

export class TinyFishFetchTool extends StructuredTool<typeof fetchSchema> {
    name = 'tinyfish_fetch'
    description = FETCH_DESC
    schema = fetchSchema
    private apiKey: string
    private format: 'markdown' | 'html' | 'json'
    private includeLinks?: boolean

    constructor(params: TinyFishFetchParams) {
        super()
        this.apiKey = params.apiKey
        if (params.description) this.description = params.description
        this.format = params.format || 'markdown'
        this.includeLinks = params.includeLinks
    }

    async _call(input: z.infer<typeof fetchSchema>): Promise<string> {
        const body: Record<string, any> = {
            urls: input.urls,
            format: this.format
        }
        if (this.includeLinks !== undefined) body.links = this.includeLinks

        const res = await fetch('https://api.fetch.tinyfish.ai/', {
            method: 'POST',
            headers: {
                'X-API-Key': this.apiKey,
                'Content-Type': 'application/json',
                Accept: 'application/json'
            },
            body: JSON.stringify(body)
        })
        const text = await res.text()
        if (!res.ok) {
            throw new Error(`TinyFish Fetch API error (${res.status}): ${text}`)
        }
        return text
    }
}

export class TinyFishWebAgentTool extends StructuredTool<typeof agentSchema> {
    name = 'tinyfish_web_agent'
    description = AGENT_DESC
    schema = agentSchema
    private apiKey: string
    private browserProfile: 'lite' | 'stealth'

    constructor(params: TinyFishAgentParams) {
        super()
        this.apiKey = params.apiKey
        if (params.description) this.description = params.description
        this.browserProfile = params.browserProfile || 'lite'
    }

    async _call(input: z.infer<typeof agentSchema>): Promise<string> {
        const res = await fetch('https://agent.tinyfish.ai/v1/automation/run-async', {
            method: 'POST',
            headers: {
                'X-API-Key': this.apiKey,
                'Content-Type': 'application/json',
                Accept: 'application/json'
            },
            body: JSON.stringify({
                url: input.url,
                goal: input.goal,
                browser_profile: this.browserProfile
            })
        })
        const text = await res.text()
        if (!res.ok) {
            throw new Error(`TinyFish Web Agent API error (${res.status}): ${text}`)
        }
        return text
    }
}
