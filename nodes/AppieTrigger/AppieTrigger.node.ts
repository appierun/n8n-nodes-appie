import type {
	IDataObject,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IPollFunctions,
} from 'n8n-workflow';
import { NodeConnectionTypes } from 'n8n-workflow';
import { appieApiRequest, asObjectArray } from '../Appie/shared/transport';

export class AppieTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Appie Trigger',
		name: 'appieTrigger',
		icon: { light: 'file:../../icons/appie.svg', dark: 'file:../../icons/appie.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: 'New Mention',
		description: 'Starts the workflow when Appie finds a new community mention',
		defaults: {
			name: 'Appie Trigger',
		},
		polling: true,
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'appieApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: {
					minValue: 1,
					maxValue: 50,
				},
				default: 50,
				description: 'Max number of results to return',
			},
		],
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const limit = this.getNodeParameter('limit') as number;
		const staticData = this.getWorkflowStaticData('node');
		const seenIds = new Set<number>(
			Array.isArray(staticData.seenIds) ? (staticData.seenIds as number[]) : [],
		);
		const isManual = this.getMode() === 'manual';

		const response = await appieApiRequest.call(this, '/api/v1/reddit/mentions', { limit });
		const mentions = asObjectArray(response.mentions);
		const newMentions = mentions.filter((mention) => {
			const id = Number(mention.id);
			return Number.isFinite(id) && (isManual || !seenIds.has(id));
		});

		for (const mention of mentions) {
			const id = Number(mention.id);
			if (Number.isFinite(id)) {
				seenIds.add(id);
			}
		}

		staticData.seenIds = Array.from(seenIds).slice(-500);

		if (!isManual && staticData.initialized !== true) {
			staticData.initialized = true;
			return null;
		}

		staticData.initialized = true;

		if (newMentions.length === 0) {
			return null;
		}

		const returnData: INodeExecutionData[] = newMentions.map((mention: IDataObject) => ({
			json: {
				...mention,
				scan_skipped: response.scan_skipped,
				scan_status: response.scan_status,
				credits_remaining: response.credits_remaining,
			},
		}));

		return [returnData];
	}
}
