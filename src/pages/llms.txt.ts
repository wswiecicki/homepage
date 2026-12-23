import type { APIRoute } from 'astro';
import { SITE } from '@lib/site';
import { getPublishedPosts, postUrl } from '@lib/blog';
import { getWork } from '@lib/work';
import { PROJECTS } from '@lib/projects';
import { OFFERS } from '@lib/offers';

const PLAIN_TEXT = { 'Content-Type': 'text/plain; charset=utf-8' };

export const GET: APIRoute = async () => {
    const posts = await getPublishedPosts();
    const work = await getWork();

    const lines = [
        `# ${SITE.name}`,
        '',
        `> ${SITE.description}`,
        '',
        `${SITE.jobTitle}. Areas of work: ${SITE.knowsAbout.join(', ')}.`,
        '',
        '## Blog',
        '',
        ...posts.map(
            (post) =>
                `- [${post.data.title}](${postUrl(post)}): ${post.data.description}` +
                ` (published ${post.data.pubDate.toISOString().slice(0, 10)})`
        ),
        '',
        '## Work',
        '',
        `See: ${SITE.url}/work/`,
        '',
        ...work.map((item) => `- ${item.data.title}: ${item.data.summary}`),
        ...PROJECTS.map((project) => `- ${project.title}: ${project.text}`),
        '',
        '## Hire',
        '',
        ...OFFERS.map((offer) => `- ${offer.title}, ${offer.time}, ${offer.price}: ${offer.text}`),
        '',
        '## Contact',
        '',
        `- Email: ${SITE.email}`,
        `- GitHub: ${SITE.socials.github}`,
        `- LinkedIn: ${SITE.socials.linkedin}`,
        '',
        `Full content of every post: ${SITE.url}/llms-full.txt`,
        '',
    ];

    return new Response(lines.join('\n'), { headers: PLAIN_TEXT });
};
