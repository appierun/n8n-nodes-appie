import type { INodeProperties } from 'n8n-workflow';

export function resourceLocatorField(options: {
	displayName: string;
	name: string;
	searchListMethod: string;
	show: { resource: string[]; operation: string[] };
	bodyProperty?: string;
}): INodeProperties {
	return {
		displayName: options.displayName,
		name: options.name,
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		required: true,
		typeOptions: {
			extractValue: true,
		},
		modes: [
			{
				displayName: 'From List',
				name: 'list',
				type: 'list',
				typeOptions: {
					searchListMethod: options.searchListMethod,
					searchable: true,
				},
			},
			{
				displayName: 'By ID',
				name: 'id',
				type: 'string',
				placeholder: 'e.g. 12',
			},
		],
		displayOptions: {
			show: options.show,
		},
		...(options.bodyProperty
			? {
					routing: {
						send: {
							type: 'body' as const,
							property: options.bodyProperty,
						},
					},
				}
			: {}),
	};
}

export function limitField(resource: string, operation: string): INodeProperties {
	return {
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: {
			minValue: 1,
			maxValue: 50,
		},
		default: 50,
		description: 'Max number of results to return',
		displayOptions: {
			show: {
				resource: [resource],
				operation: [operation],
			},
		},
		routing: {
			send: {
				type: 'query',
				property: 'limit',
			},
		},
	};
}

export function simplifyField(resource: string, operation: string): INodeProperties {
	return {
		displayName: 'Simplify',
		name: 'simplify',
		type: 'boolean',
		default: true,
		description: 'Whether to return a simplified version of the response instead of the raw data',
		displayOptions: {
			show: {
				resource: [resource],
				operation: [operation],
			},
		},
	};
}
