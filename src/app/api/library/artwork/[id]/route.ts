import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { fetchStoreGame } from '@/lib/steam';
export async function GET(request: Request, {params}: {params:Promise<{id:string}>}) {
  const session = await auth.api.getSession({headers:request.headers});
  if (!session) return Response.json({urls:[]},{status:401});
  const {id} = await params;
  const item = await prisma.userGame.findFirst({where:{id,userId:session.user.id},include:{game:true}});
  if (!item?.game.steamAppId) return Response.json({urls:[]},{status:404});
  try {
    const data = await fetchStoreGame(item.game.steamAppId);
    const urls = data.coverUrl ? [new URL('library_600x900.jpg',data.coverUrl).href,data.coverUrl] : [];
    return Response.json({urls},{headers:{'Cache-Control':'private, max-age=3600'}});
  } catch { return Response.json({urls:[]},{headers:{'Cache-Control':'no-store'}}); }
}
