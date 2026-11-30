// 保存后端API服务器地址
// var host = 'http://www.meiduo.site:8000';
var host = 'http://127.0.0.1:8000';

// 调试信息
console.log('当前API服务器地址:', host);

// 添加FastDFS图片服务器地址
window.FDFS_BASE_URL = 'http://image.meiduo.site:8888';
console.log('FastDFS图片服务器地址:', window.FDFS_BASE_URL);

// 添加静态资源服务器地址（用于本地静态资源）
window.STATIC_BASE_URL = 'http://www.meiduo.site:8090';
console.log('静态资源服务器地址:', window.STATIC_BASE_URL);