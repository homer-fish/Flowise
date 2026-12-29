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
            'Refer to <a target="_blank" href="https://docs.tinyfish.ai">official guide</a> on how to get an API Key from TinyFish'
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
