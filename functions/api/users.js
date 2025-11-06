export async function onRequest(context) {
  const users = context.env.ZION_USERS;
  const url = new URL(context.request.url);

  // init admin
  const adminKey = 'user:Administrator';
  if (!await users.get(adminKey)) {
    await users.put(adminKey, JSON.stringify({
      username:'Administrator',
      password:'Abcabcabc1',
      role:'管理员'
    }));
  }

  if (context.request.method === 'GET' && url.searchParams.get('list') === '1') {
    const { keys } = await users.list({ prefix:'user:' });
    const list = [];
    for (const k of keys) {
      const v = await users.get(k.name);
      if (!v) continue;
      const u = JSON.parse(v);
      list.push({ username:u.username, role:u.role||'普通用户', email:u.email||'', phone:u.phone||'' });
    }
    return Response.json({ users:list });
  }

  if (context.request.method !== 'POST')
    return new Response('Method Not Allowed', {status:405});

  const body = await context.request.json();

  if (body.action === 'login') {
    const ident = (body.ident||'').trim();
    const { keys } = await users.list({ prefix:'user:' });
    for (const k of keys) {
      const v = await users.get(k.name);
      if (!v) continue;
      const u = JSON.parse(v);
      if ((u.username===ident || u.email===ident || u.phone===ident) && u.password===body.password) {
        return Response.json({ user:{ username:u.username, role:u.role||'普通用户', email:u.email||'', phone:u.phone||'' } });
      }
    }
    return new Response('用户名或密码错误', {status:400});
  }

  if (body.action === 'register') {
    const username = (body.username||'').trim();
    if (!username || !body.password) return new Response('缺少参数', {status:400});
    const key = 'user:'+username;
    if (await users.get(key)) return new Response('用户名已存在', {status:400});
    await users.put(key, JSON.stringify({
      username,
      password: body.password,
      role:'普通用户',
      email: body.email||'',
      phone: body.phone||''
    }));
    return Response.json({ ok:true });
  }

  if (body.action === 'create') {
    const username = (body.username||'').trim();
    if (!username || !body.password) return new Response('缺少参数', {status:400});
    const key = 'user:'+username;
    if (await users.get(key)) return new Response('用户名已存在', {status:400});
    await users.put(key, JSON.stringify({ username, password: body.password, role:'普通用户' }));
    return Response.json({ ok:true });
  }

  if (body.action === 'remove_user') {
    if (body.username === 'Administrator')
      return new Response('不可删除默认管理员', {status:400});
    await users.delete('user:'+body.username);
    return Response.json({ ok:true });
  }

  if (body.action === 'set_name') {
    const oldKey='user:'+body.old;
    const v = await users.get(oldKey);
    if (!v) return new Response('用户不存在', {status:404});
    const newKey='user:'+body.newname;
    if (await users.get(newKey)) return new Response('新用户名已存在', {status:400});
    const u = JSON.parse(v);
    u.username = body.newname;
    await users.put(newKey, JSON.stringify(u));
    await users.delete(oldKey);
    return Response.json({ user:{ username:u.username, role:u.role||'普通用户', email:u.email||'', phone:u.phone||'' } });
  }

  if (body.action === 'set_password') {
    const key='user:'+body.username;
    const v = await users.get(key);
    if (!v) return new Response('用户不存在', {status:404});
    const u = JSON.parse(v);
    u.password = body.password;
    await users.put(key, JSON.stringify(u));
    return Response.json({ ok:true });
  }

  return new Response('Bad Request', {status:400});
}
