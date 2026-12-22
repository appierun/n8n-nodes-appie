import type {
	ILoadOptionsFunctions,
	INodeListSearchItems,
	INodeListSearchResult,
} from 'n8n-workflow';
import { appieApiRequest, asObjectArray } from './shared/transport';

function matchesFilter(name: string, filter?: string): boolean {
	if (!filter) {
		return true;
	}

	return name.toLowerCase().includes(filter.toLowerCase());
}

function toResults(
	items: Array<{ name: string; value: string | number; url?: string }>,
	filter?: string,
): INodeListSearchResult {
	const results: INodeListSearchItems[] = items
		.filter((item) => matchesFilter(item.name, filter))
		.map((item) => ({
			name: item.name,
			value: item.value,
			url: item.url,
		}));

	return { results };
}

export async function searchAuthors(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const response = await appieApiRequest.call(this, '/api/v1/authors');
	const authors = asObjectArray(response.authors);

	return toResults(
		authors.map((author) => ({
			name: String(author.author_name ?? author.id),
			value: Number(author.id),
		})),
		filter,
	);
}

export async function searchChatbots(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const response = await appieApiRequest.call(this, '/api/v1/chatbots');
	const chatbots = asObjectArray(response.chatbots);

	return toResults(
		chatbots.map((chatbot) => ({
			name: String(chatbot.name ?? chatbot.id),
			value: Number(chatbot.id),
		})),
		filter,
	);
}

export async function searchMentions(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const response = await appieApiRequest.call(this, '/api/v1/reddit/mentions', { limit: 50 });
	const mentions = asObjectArray(response.mentions);

	return toResults(
		mentions.map((mention) => ({
			name: String(mention.title ?? mention.id),
			value: Number(mention.id),
			url: mention.source_url ? String(mention.source_url) : undefined,
		})),
		filter,
	);
}

export async function searchVideoDubs(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const response = await appieApiRequest.call(this, '/api/v1/video-dubs', { limit: 50 });
	const dubs = asObjectArray(response.dubs);

	return toResults(
		dubs.map((dub) => ({
			name: `Dub ${String(dub.id)}`,
			value: Number(dub.id),
		})),
		filter,
	);
}

export async function searchVideoDubProducts(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const response = await appieApiRequest.call(this, '/api/v1/video-dubs/products');
	const products = asObjectArray(response.products);

	return toResults(
		products.map((product) => ({
			name: String(product.name ?? product.id),
			value: Number(product.id),
			url: product.url ? String(product.url) : undefined,
		})),
		filter,
	);
}

export async function searchVideoDubCaptions(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const response = await appieApiRequest.call(this, '/api/v1/video-dubs/captions', { limit: 50 });
	const captions = asObjectArray(response.captions);

	return toResults(
		captions.map((caption) => ({
			name: String(caption.filename ?? caption.id),
			value: Number(caption.id),
		})),
		filter,
	);
}
