import { getCollection, type CollectionEntry } from 'astro:content';

export type Work = CollectionEntry<'work'>;

export async function getWork(): Promise<Work[]> {
    return (await getCollection('work')).sort((a, b) => a.data.order - b.data.order);
}
