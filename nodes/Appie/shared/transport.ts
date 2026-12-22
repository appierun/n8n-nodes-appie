import type { IDataObject, ILoadOptionsFunctions, IPollFunctions } from 'n8n-workflow';

export async function appieApiRequest(
	this: ILoadOptionsFunctions | IPollFunctions,
	path: string,
	qs?: IDataObject,
): Promise<IDataObject> {
	const credentials = await this.getCredentials('appieApi');
	const baseUrl = String(credentials.baseUrl || 'https://appie.run').replace(/\/$/, '');

	return (await this.helpers.httpRequestWithAuthentication.call(this, 'appieApi', {
		method: 'GET',
		url: `${baseUrl}${path}`,
		qs,
		json: true,
	})) as IDataObject;
}

export function asObjectArray(value: unknown): IDataObject[] {
	if (!Array.isArray(value)) {
		return [];
	}

	return value.filter((item): item is IDataObject => typeof item === 'object' && item !== null);
}
