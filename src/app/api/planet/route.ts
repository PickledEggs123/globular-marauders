import {PrismaClient} from '@prisma/client';
import logger from '../../../utils/logger';
const prisma = new PrismaClient();

export async function GET(req: Request) {
    let previewUrl = "";
    let gameUrl = "";
    let error = undefined;

    try {
        const max = await prisma.planet.count();
        const planet = await prisma.planet.findFirstOrThrow({ where: { id: Math.floor(Math.random() * max) + 1 } });
        previewUrl = planet.meshUrl;
        gameUrl = planet.meshesUrl;
    } catch (e) {
        logger.error(e);
        // @ts-ignore
        error = e.message;
    }

    return new Response(JSON.stringify({
        previewUrl,
        gameUrl,
        error,
    }), {
        status: error ? 500 : 200,
    });
}