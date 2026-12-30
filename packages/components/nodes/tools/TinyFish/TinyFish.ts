import { ICommonObject, INode, INodeData, INodeParams } from '../../../src/Interface'
import { getBaseClasses, getCredentialData, getCredentialParam } from '../../../src/utils'
import {
    TinyFishSearchTool,
    TinyFishFetchTool,
    TinyFishWebAgentTool,
    SEARCH_DESC
} from './core'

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
        this.description =
            'Live web search, browser-rendered page fetching, and multi-step web agent automation via TinyFish API'
        this.inputs = [
            {
                label: 'Action',
                name: 'action',
                type: 'options',
                options: [
                    {
                        label: 'Web Search',
                        name: 'search',
                        description: 'Search the live web and return ranked results with titles, URLs, and snippets'
                    },
                    {
                        label: 'Fetch Pages',
                        name: 'fetch',
                        description: 'Render up to 10 URLs in a real browser and return clean markdown, HTML, or JSON'
                    },
                    {
                        label: 'Web Agent (Async)',
                        name: 'agent',
                        description: 'Start a browser automation run to complete a multi-step goal on a website'
                    }
                ],
                default: 'search'
            },
            {
                label: 'Tool Description',
                name: 'description',
                type: 'string',
                description: 'Optional custom description telling the LLM when to call this tool.',
                rows: 3,
                optional: true,
                additionalParams: true,
                default: SEARCH_DESC
            },
            {
                label: 'Num Results',
                name: 'numResults',
                type: 'number',
                default: 5,
                optional: true,
                additionalParams: true,
                description: 'Number of search results to return (Search action).'
            },
            {
                label: 'Location',
                name: 'location',
                type: 'string',
                placeholder: 'US',
                optional: true,
                additionalParams: true,
                description: 'Optional two-letter country code for localized search results (Search action).'
            },
            {
                label: 'Language',
                name: 'language',
                type: 'string',
                placeholder: 'en',
                optional: true,
                additionalParams: true,
                description: 'Optional language code such as en (Search action).'
            },
            {
                label: 'Fetch Format',
                name: 'format',
                type: 'options',
                options: [
                    { label: 'Markdown', name: 'markdown' },
                    { label: 'HTML', name: 'html' },
                    { label: 'JSON', name: 'json' }
                ],
                default: 'markdown',
                optional: true,
                additionalParams: true,
                description: 'Output format for extracted page content (Fetch action).'
            },
            {
                label: 'Include Links',
                name: 'includeLinks',
                type: 'boolean',
                default: false,
                optional: true,
                additionalParams: true,
                description: 'Include links found on fetched pages (Fetch action).'
            },
            {
                label: 'Browser Profile',
                name: 'browserProfile',
                type: 'options',
                options: [
                    { label: 'Lite (Standard)', name: 'lite' },
                    { label: 'Stealth (Anti-Detection)', name: 'stealth' }
                ],
                default: 'lite',
                optional: true,
                additionalParams: true,
                description: 'Browser runtime profile for Web Agent runs (Web Agent action).'
            }
        ]
        this.credential = {
            label: 'Connect Credential',
            name: 'credential',
            type: 'credential',
            credentialNames: ['tinyFishApi']
        }
        this.baseClasses = [this.type, ...getBaseClasses(TinyFishSearchTool), 'Tool']
    }

    async init(nodeData: INodeData, _: string, options: ICommonObject): Promise<any> {
        const credentialData = await getCredentialData(nodeData.credential ?? '', options)
        const tinyFishApiKey = getCredentialParam('tinyFishApiKey', credentialData, nodeData)
        if (!tinyFishApiKey) {
            throw new Error('TinyFish API key is required. Configure the TinyFish API credential.')
        }

        const action = (nodeData.inputs?.action as string) || 'search'
        const customDescription = (nodeData.inputs?.description as string) || undefined

        if (action === 'fetch') {
            return new TinyFishFetchTool({
                apiKey: tinyFishApiKey,
                description: customDescription && customDescription !== SEARCH_DESC ? customDescription : undefined,
                format: (nodeData.inputs?.format as 'markdown' | 'html' | 'json') || 'markdown',
                includeLinks: Boolean(nodeData.inputs?.includeLinks)
            })
        }

        if (action === 'agent') {
            return new TinyFishWebAgentTool({
                apiKey: tinyFishApiKey,
                description: customDescription && customDescription !== SEARCH_DESC ? customDescription : undefined,
                browserProfile: (nodeData.inputs?.browserProfile as 'lite' | 'stealth') || 'lite'
            })
        }

        const numResultsRaw = nodeData.inputs?.numResults
        return new TinyFishSearchTool({
            apiKey: tinyFishApiKey,
            description: customDescription,
            numResults: numResultsRaw ? Number(numResultsRaw) : undefined,
            location: (nodeData.inputs?.location as string) || undefined,
            language: (nodeData.inputs?.language as string) || undefined
        })
    }
}

module.exports = { nodeClass: TinyFish_Tools }
