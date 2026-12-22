import type {
	IDataObject,
	IExecuteSingleFunctions,
	INodeExecutionData,
	IN8nHttpFullResponse,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes } from 'n8n-workflow';
import { limitField, resourceLocatorField, simplifyField } from './shared/descriptions';
import {
	searchAuthors,
	searchChatbots,
	searchMentions,
	searchVideoDubCaptions,
	searchVideoDubProducts,
	searchVideoDubs,
} from './listSearch';

function splitRoot(property: string) {
	return [
		{
			type: 'rootProperty' as const,
			properties: { property },
		},
	];
}

async function simplifyMentions(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
	if (this.getNodeParameter('simplify') !== true) {
		return items;
	}

	return items.map((item) => {
		const mention = item.json;
		return {
			json: {
				id: mention.id,
				title: mention.title,
				author_name: mention.author_name,
				subreddit: mention.subreddit,
				source_url: mention.source_url,
				posted_at: mention.posted_at,
				draft: mention.draft,
			},
		};
	});
}

async function simplifyLeads(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
	if (this.getNodeParameter('simplify') !== true) {
		return items;
	}

	return items.map((item) => {
		const lead = item.json;
		return {
			json: {
				id: lead.id,
				name: lead.name,
				headline: lead.headline,
				linkedin_profile_url: lead.linkedin_profile_url,
				email: lead.email,
				phone: lead.phone,
				icp_score: lead.icp_score,
			},
		};
	});
}

async function simplifyBrain(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	if (this.getNodeParameter('simplify') !== true) {
		return items;
	}

	const body = response.body as IDataObject;
	const brain = (body.brain ?? body) as IDataObject;

	return [
		{
			json: {
				website_url: brain.website_url,
				about_website: brain.about_website,
				category: brain.category,
				key_messaging: brain.key_messaging,
				competitors: brain.competitors,
				credits_remaining: body.credits_remaining,
			},
		},
	];
}

export class Appie implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Appie',
		name: 'appie',
		icon: { light: 'file:../../icons/appie.svg', dark: 'file:../../icons/appie.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Create short links, articles, chatbot replies, mention drafts, and other Appie actions',
		defaults: {
			name: 'Appie',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'appieApi',
				required: true,
			},
		],
		requestDefaults: {
			baseURL: '={{$credentials.baseUrl}}',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
			},
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Article', value: 'article' },
					{ name: 'Author', value: 'author' },
					{ name: 'Brain', value: 'brain' },
					{ name: 'Chatbot', value: 'chatbot' },
					{ name: 'Event', value: 'event' },
					{ name: 'Link', value: 'link' },
					{ name: 'LinkedIn Lead', value: 'linkedinLead' },
					{ name: 'LinkedIn Profile', value: 'linkedinProfile' },
					{ name: 'Mention', value: 'mention' },
					{ name: 'Project', value: 'project' },
					{ name: 'Reddit Setting', value: 'redditSettings' },
					{ name: 'Video Dub', value: 'videoDub' },
					{ name: 'Video Dub Caption', value: 'videoDubCaption' },
					{ name: 'Video Dub Language', value: 'videoDubLanguage' },
					{ name: 'Video Dub Product', value: 'videoDubProduct' },
				],
				default: 'link',
			},

			// Project
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['project'] } },
				options: [
					{
						name: 'Get',
						value: 'get',
						action: 'Get project details',
						description: 'Retrieve the project bound to the API key',
						routing: { request: { method: 'GET', url: '/api/v1/me' } },
					},
				],
				default: 'get',
			},

			// Link
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['link'] } },
				options: [
					{
						name: 'Create',
						value: 'create',
						action: 'Create a short link',
						description: 'Create a short link on s.appie.run',
						routing: { request: { method: 'POST', url: '/api/v1/links' } },
					},
					{
						name: 'Get',
						value: 'get',
						action: 'Get a short link',
						description: 'Retrieve click stats for a short link',
						routing: { request: { method: 'GET', url: '/api/v1/links' } },
					},
				],
				default: 'create',
			},
			{
				displayName: 'Long URL',
				name: 'longUrl',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'e.g. https://example.com/pricing',
				description: 'Destination URL for the short link',
				displayOptions: { show: { resource: ['link'], operation: ['create'] } },
				routing: { send: { type: 'body', property: 'long_url' } },
			},
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['link'], operation: ['create'] } },
				options: [
					{
						displayName: 'Code',
						name: 'code',
						type: 'string',
						default: '',
						placeholder: 'e.g. spring',
						description: 'Optional short code, 4 to 32 letters, numbers, underscores, or hyphens',
						routing: { send: { type: 'body', property: 'code' } },
					},
				],
			},
			{
				displayName: 'Lookup By',
				name: 'lookupBy',
				type: 'options',
				options: [
					{ name: 'ID', value: 'id' },
					{ name: 'Code', value: 'code' },
				],
				default: 'code',
				required: true,
				displayOptions: { show: { resource: ['link'], operation: ['get'] } },
			},
			{
				displayName: 'Link ID',
				name: 'linkId',
				type: 'string',
				default: '',
				required: true,
				displayOptions: { show: { resource: ['link'], operation: ['get'], lookupBy: ['id'] } },
				routing: { request: { url: '=/api/v1/links/{{ toPathSegment($value) }}' } },
			},
			{
				displayName: 'Code',
				name: 'code',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'e.g. spring',
				displayOptions: { show: { resource: ['link'], operation: ['get'], lookupBy: ['code'] } },
				routing: { send: { type: 'query', property: 'code' } },
			},

			// Author
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['author'] } },
				options: [
					{
						name: 'Add Sample',
						value: 'addSample',
						action: 'Add an author writing sample',
						description: 'Add a writing sample to an author',
						routing: {
							request: {
								method: 'POST',
								url: '=/api/v1/authors/{{ toPathSegment($parameter.authorId) }}/samples',
							},
						},
					},
					{
						name: 'Create',
						value: 'create',
						action: 'Create an author',
						description: 'Create a brand-voice author',
						routing: { request: { method: 'POST', url: '/api/v1/authors' } },
					},
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many authors',
						description: 'Retrieve a list of authors',
						routing: {
							request: { method: 'GET', url: '/api/v1/authors' },
							output: { postReceive: splitRoot('authors') },
						},
					},
				],
				default: 'create',
			},
			{
				displayName: 'Author Name',
				name: 'authorName',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'e.g. Ada',
				displayOptions: { show: { resource: ['author'], operation: ['create'] } },
				routing: { send: { type: 'body', property: 'author_name' } },
			},
			{
				displayName: 'Bio',
				name: 'bio',
				type: 'string',
				typeOptions: { rows: 4 },
				default: '',
				required: true,
				description: 'At least 50 characters about how this author writes',
				displayOptions: { show: { resource: ['author'], operation: ['create'] } },
				routing: { send: { type: 'body', property: 'bio' } },
			},
			{
				displayName: 'Additional Fields',
				name: 'authorAdditionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['author'], operation: ['create'] } },
				options: [
					{
						displayName: 'Sample Content',
						name: 'sampleContent',
						type: 'string',
						typeOptions: { rows: 5 },
						default: '',
						description: 'Optional writing sample of at least 100 characters',
						routing: { send: { type: 'body', property: 'sample_content' } },
					},
				],
			},
			resourceLocatorField({
				displayName: 'Author',
				name: 'authorId',
				searchListMethod: 'searchAuthors',
				show: { resource: ['author'], operation: ['addSample'] },
			}),
			{
				displayName: 'Sample Source',
				name: 'sampleSource',
				type: 'options',
				options: [
					{ name: 'Text', value: 'content' },
					{ name: 'Blog URL', value: 'blogUrl' },
				],
				default: 'content',
				required: true,
				displayOptions: { show: { resource: ['author'], operation: ['addSample'] } },
			},
			{
				displayName: 'Content',
				name: 'sampleContent',
				type: 'string',
				typeOptions: { rows: 6 },
				default: '',
				required: true,
				description: 'At least 100 characters of writing this author would publish',
				displayOptions: {
					show: { resource: ['author'], operation: ['addSample'], sampleSource: ['content'] },
				},
				routing: { send: { type: 'body', property: 'content' } },
			},
			{
				displayName: 'Blog URL',
				name: 'blogUrl',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'e.g. https://example.com/post',
				displayOptions: {
					show: { resource: ['author'], operation: ['addSample'], sampleSource: ['blogUrl'] },
				},
				routing: { send: { type: 'body', property: 'blog_url' } },
			},

			// Article
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['article'] } },
				options: [
					{
						name: 'Create',
						value: 'create',
						action: 'Create an article',
						description: 'Start a brand-voice article. Generation continues after this request returns.',
						routing: { request: { method: 'POST', url: '/api/v1/articles' } },
					},
					{
						name: 'Get',
						value: 'get',
						action: 'Get an article',
						description: 'Retrieve article status and content',
						routing: {
							request: {
								method: 'GET',
								url: '=/api/v1/articles/{{ toPathSegment($parameter.articleId) }}',
							},
						},
					},
				],
				default: 'create',
			},
			{
				displayName: 'Topic',
				name: 'topic',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'e.g. How to brew tea',
				displayOptions: { show: { resource: ['article'], operation: ['create'] } },
				routing: { send: { type: 'body', property: 'topic' } },
			},
			{
				displayName: 'Additional Fields',
				name: 'articleAdditionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['article'], operation: ['create'] } },
				options: [
					{
						displayName: 'Article Type',
						name: 'articleType',
						type: 'options',
						options: [
							{ name: 'Deeply Researched', value: 'deeply_researched' },
							{ name: 'Light', value: 'light' },
						],
						default: 'light',
						routing: { send: { type: 'body', property: 'article_type' } },
					},
					{
						displayName: 'Author ID',
						name: 'authorId',
						type: 'string',
						default: '',
						description: 'Author to write the article. Leave empty to use the project default author.',
						routing: { send: { type: 'body', property: 'author_id' } },
					},
				],
			},
			{
				displayName: 'Article ID',
				name: 'articleId',
				type: 'string',
				default: '',
				required: true,
				displayOptions: { show: { resource: ['article'], operation: ['get'] } },
			},

			// Brain
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['brain'] } },
				options: [
					{
						name: 'Get',
						value: 'get',
						action: 'Get the brain',
						description: 'Retrieve the project Brain',
						routing: {
							request: { method: 'GET', url: '/api/v1/brain' },
							output: { postReceive: [simplifyBrain] },
						},
					},
					{
						name: 'Update',
						value: 'update',
						action: 'Update the brain',
						description: 'Update one or more Brain fields',
						routing: { request: { method: 'PATCH', url: '/api/v1/brain' } },
					},
				],
				default: 'get',
			},
			simplifyField('brain', 'get'),
			{
				displayName: 'Update Fields',
				name: 'brainUpdateFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['brain'], operation: ['update'] } },
				options: [
					{
						displayName: 'About Website',
						name: 'aboutWebsite',
						type: 'string',
						typeOptions: { rows: 4 },
						default: '',
						routing: { send: { type: 'body', property: 'about_website' } },
					},
					{
						displayName: 'Category',
						name: 'category',
						type: 'options',
						options: [
							{ name: 'B2B Sales', value: 'b2b_sales' },
							{ name: 'Blog', value: 'blog' },
							{ name: 'Content', value: 'content' },
							{ name: 'Corporate', value: 'corporate' },
							{ name: 'Ecommerce', value: 'ecommerce' },
							{ name: 'Marketplace', value: 'marketplace' },
							{ name: 'News', value: 'news' },
							{ name: 'Other', value: 'other' },
							{ name: 'Portfolio', value: 'portfolio' },
							{ name: 'SaaS', value: 'saas' },
						],
						default: 'other',
						routing: { send: { type: 'body', property: 'category' } },
					},
					{
						displayName: 'Website URL',
						name: 'websiteUrl',
						type: 'string',
						default: '',
						placeholder: 'e.g. https://example.com',
						routing: { send: { type: 'body', property: 'website_url' } },
					},
				],
			},

			// Chatbot
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['chatbot'] } },
				options: [
					{
						name: 'Add Content',
						value: 'addContent',
						action: 'Add chatbot knowledge',
						description: 'Add a knowledge source to a chatbot',
						routing: {
							request: {
								method: 'POST',
								url: '=/api/v1/chatbots/{{ toPathSegment($parameter.chatbotId) }}/content',
							},
						},
					},
					{
						name: 'Ask',
						value: 'ask',
						action: 'Ask a chatbot',
						description: 'Send a message to a chatbot and return the reply',
						routing: {
							request: {
								method: 'POST',
								url: '=/api/v1/chatbots/{{ toPathSegment($parameter.chatbotId) }}/messages',
							},
						},
					},
					{
						name: 'Create',
						value: 'create',
						action: 'Create a chatbot',
						description: 'Create a chatbot',
						routing: { request: { method: 'POST', url: '/api/v1/chatbots' } },
					},
					{
						name: 'Get',
						value: 'get',
						action: 'Get a chatbot',
						description: 'Retrieve chatbot status',
						routing: {
							request: {
								method: 'GET',
								url: '=/api/v1/chatbots/{{ toPathSegment($parameter.chatbotId) }}',
							},
						},
					},
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many chatbots',
						description: 'Retrieve a list of chatbots',
						routing: {
							request: { method: 'GET', url: '/api/v1/chatbots' },
							output: { postReceive: splitRoot('chatbots') },
						},
					},
				],
				default: 'ask',
			},
			{
				displayName: 'Name',
				name: 'chatbotName',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'e.g. Help',
				displayOptions: { show: { resource: ['chatbot'], operation: ['create'] } },
				routing: { send: { type: 'body', property: 'name' } },
			},
			{
				displayName: 'Additional Fields',
				name: 'chatbotAdditionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['chatbot'], operation: ['create'] } },
				options: [
					{
						displayName: 'System Prompt',
						name: 'systemPrompt',
						type: 'string',
						typeOptions: { rows: 4 },
						default: '',
						routing: { send: { type: 'body', property: 'system_prompt' } },
					},
				],
			},
			resourceLocatorField({
				displayName: 'Chatbot',
				name: 'chatbotId',
				searchListMethod: 'searchChatbots',
				show: { resource: ['chatbot'], operation: ['addContent', 'ask', 'get'] },
			}),
			{
				displayName: 'Message',
				name: 'message',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				required: true,
				displayOptions: { show: { resource: ['chatbot'], operation: ['ask'] } },
				routing: { send: { type: 'body', property: 'message' } },
			},
			{
				displayName: 'Additional Fields',
				name: 'askAdditionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['chatbot'], operation: ['ask'] } },
				options: [
					{
						displayName: 'Session ID',
						name: 'sessionId',
						type: 'string',
						default: '',
						description: 'Continue an earlier conversation',
						routing: { send: { type: 'body', property: 'session_id' } },
					},
				],
			},
			{
				displayName: 'Content Type',
				name: 'contentType',
				type: 'options',
				options: [
					{ name: 'Article', value: 'article' },
					{ name: 'Sitemap', value: 'sitemap' },
					{ name: 'Text', value: 'text' },
					{ name: 'URL', value: 'url' },
				],
				default: 'text',
				required: true,
				displayOptions: { show: { resource: ['chatbot'], operation: ['addContent'] } },
				routing: { send: { type: 'body', property: 'content_type' } },
			},
			{
				displayName: 'Title',
				name: 'contentTitle',
				type: 'string',
				default: '',
				required: true,
				displayOptions: {
					show: { resource: ['chatbot'], operation: ['addContent'], contentType: ['text'] },
				},
				routing: { send: { type: 'body', property: 'title' } },
			},
			{
				displayName: 'Content',
				name: 'contentBody',
				type: 'string',
				typeOptions: { rows: 5 },
				default: '',
				required: true,
				displayOptions: {
					show: { resource: ['chatbot'], operation: ['addContent'], contentType: ['text'] },
				},
				routing: { send: { type: 'body', property: 'content' } },
			},
			{
				displayName: 'URL',
				name: 'contentUrl',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'e.g. https://example.com/docs',
				displayOptions: {
					show: { resource: ['chatbot'], operation: ['addContent'], contentType: ['url', 'sitemap'] },
				},
				routing: { send: { type: 'body', property: 'url' } },
			},
			{
				displayName: 'Article ID',
				name: 'contentArticleId',
				type: 'string',
				default: '',
				required: true,
				displayOptions: {
					show: { resource: ['chatbot'], operation: ['addContent'], contentType: ['article'] },
				},
				routing: { send: { type: 'body', property: 'article_id' } },
			},

			// Mention
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['mention'] } },
				options: [
					{
						name: 'Draft Reply',
						value: 'draftReply',
						action: 'Draft a mention reply',
						description: 'Create a reply draft. Appie never posts the reply.',
						routing: {
							request: {
								method: 'POST',
								url: '=/api/v1/reddit/mentions/{{ toPathSegment($parameter.mentionId) }}/reply',
							},
						},
					},
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many mentions',
						description: 'Retrieve community mention threads for saved keywords',
						routing: {
							request: { method: 'GET', url: '/api/v1/reddit/mentions' },
							output: { postReceive: [...splitRoot('mentions'), simplifyMentions] },
						},
					},
				],
				default: 'getAll',
			},
			limitField('mention', 'getAll'),
			simplifyField('mention', 'getAll'),
			resourceLocatorField({
				displayName: 'Mention',
				name: 'mentionId',
				searchListMethod: 'searchMentions',
				show: { resource: ['mention'], operation: ['draftReply'] },
			}),

			// Reddit settings
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['redditSettings'] } },
				options: [
					{
						name: 'Get',
						value: 'get',
						action: 'Get reddit settings',
						description: 'Retrieve mention keywords, competitors, and custom prompt',
						routing: { request: { method: 'GET', url: '/api/v1/reddit/settings' } },
					},
					{
						name: 'Update',
						value: 'update',
						action: 'Update reddit settings',
						description: 'Update mention keywords, competitors, or custom prompt',
						routing: { request: { method: 'PATCH', url: '/api/v1/reddit/settings' } },
					},
				],
				default: 'get',
			},
			{
				displayName: 'Update Fields',
				name: 'redditUpdateFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['redditSettings'], operation: ['update'] } },
				options: [
					{
						displayName: 'Competitors',
						name: 'competitors',
						type: 'string',
						typeOptions: { multipleValues: true },
						default: [],
						routing: { send: { type: 'body', property: 'competitors' } },
					},
					{
						displayName: 'Custom Prompt',
						name: 'customPrompt',
						type: 'string',
						typeOptions: { rows: 3 },
						default: '',
						routing: { send: { type: 'body', property: 'custom_prompt' } },
					},
					{
						displayName: 'Keywords',
						name: 'keywords',
						type: 'string',
						typeOptions: { multipleValues: true },
						default: [],
						routing: { send: { type: 'body', property: 'keywords' } },
					},
				],
			},

			// LinkedIn profile
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['linkedinProfile'] } },
				options: [
					{
						name: 'Create or Update',
						value: 'upsert',
						action: 'Create or update a linkedin profile',
						description: 'Create a new record, or update the current one if it already exists (upsert)',
						routing: { request: { method: 'PUT', url: '/api/v1/linkedin/profiles' } },
					},
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many linkedin profiles',
						description: 'Retrieve tracked LinkedIn profiles',
						routing: {
							request: { method: 'GET', url: '/api/v1/linkedin/profiles' },
							output: { postReceive: splitRoot('profiles') },
						},
					},
				],
				default: 'getAll',
			},
			{
				displayName: 'Profile URL',
				name: 'profileUrl',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'e.g. https://www.linkedin.com/in/example',
				displayOptions: { show: { resource: ['linkedinProfile'], operation: ['upsert'] } },
				routing: { send: { type: 'body', property: 'profile_url' } },
			},
			{
				displayName: 'Additional Fields',
				name: 'linkedinProfileAdditionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['linkedinProfile'], operation: ['upsert'] } },
				options: [
					{
						displayName: 'Tracking Enabled',
						name: 'trackingEnabled',
						type: 'boolean',
						default: true,
						description: 'Whether Appie should keep scanning this profile',
						routing: { send: { type: 'body', property: 'tracking_enabled' } },
					},
				],
			},

			// LinkedIn leads
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['linkedinLead'] } },
				options: [
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many linkedin leads',
						description: 'Retrieve LinkedIn leads, including email and phone when a lookup has found them',
						routing: {
							request: { method: 'GET', url: '/api/v1/linkedin/leads' },
							output: { postReceive: [...splitRoot('leads'), simplifyLeads] },
						},
					},
				],
				default: 'getAll',
			},
			limitField('linkedinLead', 'getAll'),
			simplifyField('linkedinLead', 'getAll'),
			{
				displayName: 'Filters',
				name: 'leadFilters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: { show: { resource: ['linkedinLead'], operation: ['getAll'] } },
				options: [
					{
						displayName: 'Tracked Profile ID',
						name: 'trackedProfileId',
						type: 'string',
						default: '',
						routing: { send: { type: 'query', property: 'tracked_profile_id' } },
					},
				],
			},

			// Video dub product / language
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['videoDubProduct'] } },
				options: [
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many video dub products',
						description: 'Retrieve products a Video Dub can use',
						routing: {
							request: { method: 'GET', url: '/api/v1/video-dubs/products' },
							output: { postReceive: splitRoot('products') },
						},
					},
				],
				default: 'getAll',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['videoDubLanguage'] } },
				options: [
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many video dub languages',
						description: 'Retrieve language names and translation modes',
						routing: { request: { method: 'GET', url: '/api/v1/video-dubs/languages' } },
					},
				],
				default: 'getAll',
			},

			// Video dub
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['videoDub'] } },
				options: [
					{
						name: 'Apply Caption',
						value: 'applyCaption',
						action: 'Apply video dub captions',
						description: 'Apply captions to finished languages of a Video Dub',
						routing: {
							request: {
								method: 'POST',
								url: '=/api/v1/video-dubs/{{ toPathSegment($parameter.videoDubId) }}/caption',
							},
						},
					},
					{
						name: 'Approve Script',
						value: 'approveScript',
						action: 'Approve a video dub script',
						description: 'Save a language script and optionally start rendering',
						routing: {
							request: {
								method: 'POST',
								url: '=/api/v1/video-dubs/{{ toPathSegment($parameter.videoDubId) }}/languages/{{ toPathSegment($parameter.languageId) }}/approve',
							},
						},
					},
					{
						name: 'Create',
						value: 'create',
						action: 'Create a video dub',
						description: 'Save a source video. This does not start translation.',
						routing: { request: { method: 'POST', url: '/api/v1/video-dubs' } },
					},
					{
						name: 'Get',
						value: 'get',
						action: 'Get a video dub',
						description: 'Retrieve Video Dub status, scripts, and finished video URLs',
						routing: {
							request: {
								method: 'GET',
								url: '=/api/v1/video-dubs/{{ toPathSegment($parameter.videoDubId) }}',
							},
						},
					},
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many video dubs',
						description: 'Retrieve Video Dubs, newest first',
						routing: {
							request: { method: 'GET', url: '/api/v1/video-dubs' },
							output: { postReceive: splitRoot('dubs') },
						},
					},
					{
						name: 'Retry',
						value: 'retry',
						action: 'Retry a video dub',
						description: 'Retry failed languages that have no output video',
						routing: {
							request: {
								method: 'POST',
								url: '=/api/v1/video-dubs/{{ toPathSegment($parameter.videoDubId) }}/retry',
							},
						},
					},
					{
						name: 'Start',
						value: 'start',
						action: 'Start a video dub',
						description: 'Start dubbing into target languages. Each new language spends credits.',
						routing: {
							request: {
								method: 'POST',
								url: '=/api/v1/video-dubs/{{ toPathSegment($parameter.videoDubId) }}/start',
							},
						},
					},
				],
				default: 'create',
			},
			limitField('videoDub', 'getAll'),
			resourceLocatorField({
				displayName: 'Video Dub',
				name: 'videoDubId',
				searchListMethod: 'searchVideoDubs',
				show: {
					resource: ['videoDub'],
					operation: ['applyCaption', 'approveScript', 'get', 'retry', 'start'],
				},
			}),
			resourceLocatorField({
				displayName: 'Product',
				name: 'productId',
				searchListMethod: 'searchVideoDubProducts',
				show: { resource: ['videoDub'], operation: ['create'] },
				bodyProperty: 'product_id',
			}),
			{
				displayName: 'Source Video URL',
				name: 'sourceVideoUrl',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'e.g. https://example.com/video.mp4',
				displayOptions: { show: { resource: ['videoDub'], operation: ['create'] } },
				routing: { send: { type: 'body', property: 'source_video_url' } },
			},
			{
				displayName: 'Original Language',
				name: 'originalLanguage',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'e.g. English',
				displayOptions: { show: { resource: ['videoDub'], operation: ['create'] } },
				routing: { send: { type: 'body', property: 'original_language' } },
			},
			{
				displayName: 'Target Languages',
				name: 'targetLanguages',
				type: 'string',
				typeOptions: { multipleValues: true },
				default: [],
				required: true,
				displayOptions: { show: { resource: ['videoDub'], operation: ['start'] } },
				routing: { send: { type: 'body', property: 'target_languages' } },
			},
			{
				displayName: 'Additional Fields',
				name: 'startAdditionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['videoDub'], operation: ['start'] } },
				options: [
					{
						displayName: 'Caption Mode',
						name: 'captionMode',
						type: 'options',
						options: [
							{ name: 'Fixed', value: 'fixed' },
							{ name: 'Script', value: 'script' },
						],
						default: 'script',
						routing: { send: { type: 'body', property: 'caption_mode' } },
					},
					{
						displayName: 'Caption Text',
						name: 'captionText',
						type: 'string',
						default: '',
						routing: { send: { type: 'body', property: 'caption_text' } },
					},
					{
						displayName: 'Translation Mode',
						name: 'translationMode',
						type: 'options',
						options: [
							{ name: 'Audio', value: 'audio' },
							{ name: 'Precision', value: 'precision' },
							{ name: 'Speed', value: 'speed' },
						],
						default: 'precision',
						routing: { send: { type: 'body', property: 'translation_mode' } },
					},
				],
			},
			{
				displayName: 'Caption Mode',
				name: 'applyCaptionMode',
				type: 'options',
				options: [
					{ name: 'Fixed', value: 'fixed' },
					{ name: 'Script', value: 'script' },
				],
				default: 'script',
				required: true,
				displayOptions: { show: { resource: ['videoDub'], operation: ['applyCaption'] } },
				routing: { send: { type: 'body', property: 'caption_mode' } },
			},
			{
				displayName: 'Caption Text',
				name: 'applyCaptionText',
				type: 'string',
				default: '',
				required: true,
				displayOptions: {
					show: { resource: ['videoDub'], operation: ['applyCaption'], applyCaptionMode: ['fixed'] },
				},
				routing: { send: { type: 'body', property: 'caption_text' } },
			},
			{
				displayName: 'Language ID',
				name: 'languageId',
				type: 'string',
				default: '',
				required: true,
				description: 'Language ID from Get Video Dub',
				displayOptions: { show: { resource: ['videoDub'], operation: ['approveScript'] } },
			},
			{
				displayName: 'Approve',
				name: 'approve',
				type: 'boolean',
				default: true,
				required: true,
				description: 'Whether to start rendering after saving the script',
				displayOptions: { show: { resource: ['videoDub'], operation: ['approveScript'] } },
				routing: { send: { type: 'body', property: 'approve' } },
			},
			{
				displayName: 'Additional Fields',
				name: 'approveAdditionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['videoDub'], operation: ['approveScript'] } },
				options: [
					{
						displayName: 'SRT Text',
						name: 'srtText',
						type: 'string',
						typeOptions: { rows: 6 },
						default: '',
						description: 'Replacement SRT script. Leave empty to keep the current script.',
						routing: { send: { type: 'body', property: 'srt_text' } },
					},
				],
			},

			// Video dub captions
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['videoDubCaption'] } },
				options: [
					{
						name: 'Create',
						value: 'create',
						action: 'Create video dub captions',
						description: 'Burn a caption onto videos from public URLs',
						routing: { request: { method: 'POST', url: '/api/v1/video-dubs/captions' } },
					},
					{
						name: 'Get',
						value: 'get',
						action: 'Get a video dub caption',
						description: 'Retrieve one caption job',
						routing: {
							request: {
								method: 'GET',
								url: '=/api/v1/video-dubs/captions/{{ toPathSegment($parameter.captionId) }}',
							},
						},
					},
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many video dub captions',
						description: 'Retrieve standalone caption jobs',
						routing: {
							request: { method: 'GET', url: '/api/v1/video-dubs/captions' },
							output: { postReceive: splitRoot('captions') },
						},
					},
				],
				default: 'create',
			},
			limitField('videoDubCaption', 'getAll'),
			resourceLocatorField({
				displayName: 'Product',
				name: 'captionProductId',
				searchListMethod: 'searchVideoDubProducts',
				show: { resource: ['videoDubCaption'], operation: ['create'] },
				bodyProperty: 'product_id',
			}),
			{
				displayName: 'Caption Text',
				name: 'standaloneCaptionText',
				type: 'string',
				default: '',
				required: true,
				displayOptions: { show: { resource: ['videoDubCaption'], operation: ['create'] } },
				routing: { send: { type: 'body', property: 'caption_text' } },
			},
			{
				displayName: 'Video URLs',
				name: 'videoUrls',
				type: 'string',
				typeOptions: { multipleValues: true },
				default: [],
				required: true,
				displayOptions: { show: { resource: ['videoDubCaption'], operation: ['create'] } },
				routing: { send: { type: 'body', property: 'video_urls' } },
			},
			resourceLocatorField({
				displayName: 'Caption',
				name: 'captionId',
				searchListMethod: 'searchVideoDubCaptions',
				show: { resource: ['videoDubCaption'], operation: ['get'] },
			}),

			// Event
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['event'] } },
				options: [
					{
						name: 'Create',
						value: 'create',
						action: 'Create an event',
						description: 'Store a product event for journeys and conversions',
						routing: { request: { method: 'POST', url: '/event_store/api/v1/events' } },
					},
				],
				default: 'create',
			},
			{
				displayName: 'Event Name',
				name: 'eventName',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'e.g. signup',
				displayOptions: { show: { resource: ['event'], operation: ['create'] } },
				routing: { send: { type: 'body', property: 'event_name' } },
			},
			{
				displayName: 'User Key',
				name: 'userKey',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'e.g. user_123',
				displayOptions: { show: { resource: ['event'], operation: ['create'] } },
				routing: { send: { type: 'body', property: 'user_key' } },
			},
			{
				displayName: 'Additional Fields',
				name: 'eventAdditionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['event'], operation: ['create'] } },
				options: [
					{
						displayName: 'Metadata',
						name: 'metadata',
						type: 'json',
						default: '{}',
						routing: { send: { type: 'body', property: 'metadata' } },
					},
				],
			},
		],
	};

	methods = {
		listSearch: {
			searchAuthors,
			searchChatbots,
			searchMentions,
			searchVideoDubs,
			searchVideoDubProducts,
			searchVideoDubCaptions,
		},
	};
}
