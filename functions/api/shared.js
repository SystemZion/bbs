export async function onRequest(context) {
  const db = context.env.ZION_SHARED;

  if (context.request.method === 'GET') {
    const { keys } = await db.list({ prefix:'file:' });
    const arr = [];
    for (const k of keys) {
      const v = await db.get(k.name);
      if (!v) continue;
      arr.push(JSON.parse(v));
    }
    arr.sort((a,b)=>b.ts-a.ts);
    return Response.json({ files:arr });
  }

  if (context.request.method !== 'POST')
    return new Response('Method Not Allowed',{status:405});

  const body = await context.request.json();
  if (body.action === 'upload') {
    const id = crypto.randomUUID();
    const item = {
      id,
      uploader: body.uploader || '匿名',
      name: body.name || 'file',
      type: body.type || 'application/octet-stream',
      dataURL: body.dataURL || '',
      ts: Date.now()
    };
    await db.put('file:'+id, JSON.stringify(item));
    return Response.json({ ok:true, id });
  }

  return new Response('Bad Request',{status:400});
}
