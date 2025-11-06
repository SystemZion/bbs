export async function onRequest(context) {
  const db = context.env.ZION_POSTS;
  const url = new URL(context.request.url);
  const catsKey = 'meta:categories';
  const annKey = 'meta:announcement';

  async function getCats(){
    const v = await db.get(catsKey);
    if (!v) {
      const def = { categories:['综合','公告','学习交流'] };
      await db.put(catsKey, JSON.stringify(def));
      return def.categories;
    }
    return (JSON.parse(v).categories)||[];
  }

  if (url.searchParams.get('announce') === '1') {
    const t = await db.get(annKey) || '';
    return Response.json({ text:t });
  }

  if (context.request.method === 'GET') {
    if (url.searchParams.get('cats') === '1') {
      const cats = await getCats();
      return Response.json({ categories:cats });
    }
    const { keys } = await db.list({ prefix:'post:' });
    const arr = [];
    for (const k of keys) {
      const v = await db.get(k.name);
      if (!v) continue;
      arr.push(JSON.parse(v));
    }
    arr.sort((a,b)=>b.ts-a.ts);
    return Response.json({ posts:arr });
  }

  if (context.request.method !== 'POST')
    return new Response('Method Not Allowed',{status:405});

  const body = await context.request.json();

  if (body.action === 'add_category') {
    const cats = await getCats();
    if (body.name && !cats.includes(body.name)) {
      cats.push(body.name);
      await db.put(catsKey, JSON.stringify({categories:cats}));
    }
    return Response.json({ ok:true });
  }

  if (body.action === 'del_category') {
    const cats = await getCats();
    const next = cats.filter(c=>c!==body.name);
    await db.put(catsKey, JSON.stringify({categories:next}));
    return Response.json({ ok:true });
  }

  if (body.action === 'set_announce') {
    await db.put(annKey, body.text || '');
    return Response.json({ ok:true });
  }

  if (body.action === 'create') {
    const id = crypto.randomUUID();
    const item = {
      id,
      author: body.author || '匿名',
      category: body.category || '综合',
      content: body.content || '',
      attachment: body.attachment || null,
      likes: 0,
      likedBy: [],
      comments: [],
      ts: Date.now()
    };
    await db.put('post:'+id, JSON.stringify(item));
    return Response.json({ ok:true, id });
  }

  if (body.action === 'like') {
    const key='post:'+body.id;
    const v = await db.get(key);
    if (!v) return new Response('帖子不存在',{status:404});
    const p = JSON.parse(v);
    p.likedBy = p.likedBy || [];
    if (!p.likedBy.includes(body.user)) {
      p.likedBy.push(body.user);
      p.likes = (p.likes || 0) + 1;
      await db.put(key, JSON.stringify(p));
    }
    return Response.json({ ok:true, likes:p.likes||0 });
  }

  if (body.action === 'comment') {
    const key='post:'+body.id;
    const v = await db.get(key);
    if (!v) return new Response('帖子不存在',{status:404});
    const p = JSON.parse(v);
    p.comments = p.comments || [];
    p.comments.push({ user:body.user||'匿名', text:body.text||'', ts:Date.now() });
    await db.put(key, JSON.stringify(p));
    return Response.json({ ok:true });
  }

  if (body.action === 'delete') {
    await db.delete('post:'+body.id);
    return Response.json({ ok:true });
  }

  return new Response('Bad Request',{status:400});
}
