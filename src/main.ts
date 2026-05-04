import { Actor, log } from 'apify';
import RssParser from 'rss-parser';

const parser = new RssParser({
    customFields: {
        item: [
            ['dc:creator', 'creator'],
            ['media:content', 'mediaContent'],
            ['media:thumbnail', 'mediaThumbnail'],
            ['content:encoded', 'contentEncoded'],
            ['feedburner:origLink', 'origLink'],
            ['comments', 'comments'],
            ['source', 'source'],
            ['itunes', 'itunes'],
        ],
    },
});

await Actor.init();

const input = (await Actor.getInput()) as Record<string, unknown> | null | undefined;
const feedUrl = input?.feedUrl as string | undefined;

if (!feedUrl) {
    log.error('Missing required input: feedUrl');
    await Actor.exit();
    process.exit(1);
}

log.info(`Fetching feed: ${feedUrl}`);

let feed;
try {
    feed = await parser.parseURL(feedUrl);
} catch (err) {
    log.exception(err as Error, 'Failed to fetch or parse feed');
    await Actor.exit();
    process.exit(1);
}

log.info(`Feed parsed: "${feed.title}" with ${feed.items?.length ?? 0} items`);

const feedMetadata = {
    title: feed.title ?? null,
    description: feed.description ?? null,
    link: feed.link ?? null,
    feedUrl: feed.feedUrl ?? null,
    language: feed.language ?? null,
    lastBuildDate: feed.lastBuildDate ?? null,
    pubDate: feed.pubDate ?? null,
    generator: feed.generator ?? null,
    docs: feed.docs ?? null,
    managingEditor: feed.managingEditor ?? null,
    webMaster: feed.webMaster ?? null,
    copyright: feed.copyright ?? null,
    image: feed.image ?? null,
    categories: feed.categories ?? [],
    paginationLinks: feed.paginationLinks ?? null,
};

await Actor.setValue('feed-metadata', feedMetadata);

const items = (feed.items ?? []).map((item) => {
    const extended = item as unknown as Record<string, unknown>;
    return {
        title: item.title ?? null,
        link: item.link ?? null,
        pubDate: item.pubDate ?? null,
        isoDate: item.isoDate ?? null,
        content: item.content ?? null,
        contentSnippet: item.contentSnippet ?? null,
        summary: item.summary ?? null,
        categories: item.categories ?? [],
        creator: extended.creator ?? null,
        guid: item.guid ?? null,
        enclosure: item.enclosure ?? null,
        mediaContent: extended.mediaContent ?? null,
        mediaThumbnail: extended.mediaThumbnail ?? null,
        contentEncoded: extended.contentEncoded ?? null,
        origLink: extended.origLink ?? null,
        comments: extended.comments ?? null,
        source: extended.source ?? null,
        itunes: extended.itunes ?? null,
    };
});

for (const item of items) {
    await Actor.pushData(item);
}

log.info(`Pushed ${items.length} items to dataset`);

await Actor.exit();
