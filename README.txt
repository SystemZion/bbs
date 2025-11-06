Class 2 Forum - Optimized UI (Cloudflare Pages + KV)

部署：
1. 创建三个 KV 命名空间：class2_users, class2_posts, class2_shared。
2. Pages 项目上传本 ZIP：Build command 留空，Output directory = .，Functions directory = functions。
3. 在 Settings -> Functions -> Bindings 绑定：
   ZION_USERS  -> class2_users
   ZION_POSTS  -> class2_posts
   ZION_SHARED -> class2_shared
4. Retry deployment，访问域名测试注册/登录。

说明：
- 管理员 Administrator/Abcabcabc1 仅在后端初始化，不在前端展示。
- UI 蓝紫渐变 + 玻璃拟态，避免 eval/new Function，兼容 CSP。
- 帖子支持单用户单帖一次点赞、评论、附件预览。
