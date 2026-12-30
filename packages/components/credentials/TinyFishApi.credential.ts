import { INodeParams, INodeCredential } from '../src/Interface'

class TinyFishApi implements INodeCredential {
    label: string
    name: string
    version: number
    description: string
    inputs: INodeParams[]

    constructor() {
        this.label = 'TinyFish API'
        this.name = 'tinyFishApi'
        this.version = 1.0
        this.description =
            'Connect your TinyFish API key for web search, page fetching, and browser automation. Get a key at https://agent.tinyfish.ai/api-keys'
        this.inputs = [
            {
                label: 'TinyFish API Key',
                name: 'tinyFishApiKey',
                type: 'password'
            }
        ]
    }
}

module.exports = { credClass: TinyFishApi }
