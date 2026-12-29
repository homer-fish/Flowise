import { ICommonObject, INode, INodeData, INodeParams } from '../../../src/Interface'
import { getBaseClasses, getCredentialData, getCredentialParam } from '../../../src/utils'
import { FETCH_DESC, SEARCH_DESC, TinyFishFetchTool, TinyFishSearchTool } from './core'

class TinyFish_Tools implements INode {
    label: string
    name: string
    version: number
    description: string
    type: string
    icon: string
    category: string
    baseClasses: string[]
    credential: INodeParams
    inputs: INodeParams[]

    constructor() {
        this.label = 'TinyFish'
        this.name = 'tinyFish'
        this.version = 1.0
        this.type = 'TinyFish'
        this.icon = 'tinyfish.svg'
        this.category = 'Tools'
        this.description = 'Search the live web or render JavaScript-heavy pages into clean Markdown, HTML, or JSON with TinyFish API'
        this.credential = {
            label: 'Connect Credential',
            name: 'credential',
            type: 'credential',
            credentialNames: ['tinyFishApi']
        }
        this.inputs = [
            {
                label: 'Mode',
                name: 'mode',
                type: 'options',
                options: [
                    {
                        label: 'Web Search',
                        name: 'search',
                        description: 'Search the live web via https://api.search.tinyfish.ai/'
                    },
                    {
                        label: 'Web Fetch',
                        name: 'fetch',
                        description: 'Render up to 10 URLs in a real browser via https://api.fetch.tinyfish.ai/'
                    }
                ],
                default: 'search'
            },
            {
                label: 'Tool Description',
                name: 'description',
                type: 'string',
                rows: 4,
                optional: true,
                additionalParams: true,
                description: 'Optional custom description for the LLM to decide when to invoke this tool.'
            },
            {
                label: 'Max Results (Search)',
                name: 'maxResults',
                type: 'number',
                default: 5,
                step: 1,
                optional: true,
                additionalParams: true,
                description: 'Maximum number of search results to return (Web Search mode).'
            },
            {
                label: 'Location (Search)',
                name: 'location',
                type: 'string',
                optional: true,
                additionalParams: true,
                placeholder: 'US',
                description: 'Optional two-letter country code for localized search results (Web Search mode).'
            },
            {
                label: 'Language (Search)',
                name: 'language',
                type: 'string',
                optional: true,
                additionalParams: true,
                placeholder: 'en',
                description: 'Optional language code for search results (Web Search mode).'
            },
            {
                label: 'Output Format (Fetch)',
                name: 'fetchFormat',
                type: 'options',
                options: [
                    { label: 'Markdown', name: 'markdown' },
                    { label: 'HTML', name: 'html' },
                    { label: 'JSON', name: 'json' }
                ],
                default: 'markdown',
                optional: true,
                additionalParams: true,
                description: 'Extracted page content format (Web Fetch mode).'
            },
            {
                label: 'Include Links (Fetch)',
                name: 'includeLinks',
                type: 'boolean',
                default: false,
                optional: true,
                additionalParams: true,
                description: 'Include links extracted from each page (Web Fetch mode).'
            },
            {
                label: 'Include Image Links (Fetch)',
                name: 'includeImageLinks',
                type: 'boolean',
                default: false,
                optional: true,
                additionalParams: true,
                description: 'Include image URLs extracted from each page (Web Fetch mode).'
            }
        ]
        this.baseClasses = [this.type, ...getBaseClasses(TinyFishSearchTool), 'Tool']
    }

    async init(nodeData: INodeData, _: string, options: ICommonObject): Promise<any> {
        const credentialData = await getCredentialData(nodeData.credential ?? '', options)
        const tinyFishApiKey = getCredentialParam('tinyFishApiKey', credentialData, nodeData)
        if (!tinyFishApiKey) {
            throw new Error('TinyFish API key is required')
        }

        const mode = (nodeData.inputs?.mode as string) || 'search'
        const customDescription = (nodeData.inputs?.description as string) || undefined

        if (mode === 'fetch') {
            const format = ((nodeData.inputs?.fetchFormat as string) || 'markdown') as 'markdown' | 'html' | 'json'
            const links = Boolean(nodeData.inputs?.includeLinks)
            const imageLinks = Boolean(nodeData.inputs?.includeImageLinks)
            return new TinyFishFetchTool({
                apiKey: tinyFishApiKey,
                description: customDescription || FETCH_DESC,
                format,
                links,
                imageLinks
            })
        }

        const rawMaxResults = nodeData.inputs?.maxResults
        const maxResults = rawMaxResults ? parseInt(String(rawMaxResults), 10) : 5
        const location = (nodeData.inputs?.location as string) || undefined
        const language = (nodeData.inputs?.language as string) || undefined

        return new TinyFishSearchTool({
            apiKey: tinyFishApiKey,
            description: customDescription || SEARCH_DESC,
            maxResults: Number.isFinite(maxResults) && maxResults > 0 ? maxResults : 5,
            location,
            language
        })
    }
}

module.exports = { nodeClass: TinyFish_Tools }
