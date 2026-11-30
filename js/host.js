// 后端 API 地址（纯静态演示：留空即同源请求，由 demo_site.js 在本地接管）
var host = '';

// 站点根路径：兼容本地 http://127.0.0.1:8090/ 与 GitHub Pages 的 /meiduo/ 子路径
(function () {
  var p = window.location.pathname || '/';
  var root = p.slice(0, p.lastIndexOf('/') + 1).replace(/\/+$/, '');
  if (!root) root = '.';           // 根目录部署时用相对路径，避免空串触发旧的绝对地址兜底
  window.STATIC_BASE_URL = root;   // 例如 '' 或 '/meiduo'
  window.FDFS_BASE_URL = root;     // 演示环境没有 FastDFS，同样按同源处理
})();

console.log('当前API服务器地址:', host || '(同源)');
console.log('静态资源基址:', window.STATIC_BASE_URL || '/');
