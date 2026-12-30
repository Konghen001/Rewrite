// 澎湃新闻净化：关闭 AI 问答入口，过滤信息流视频新闻
// 匹配接口：
//   /appapi/ai/aiConfig/get        -> aiAskSwitch 等开关置 false
//   /api/appHome/homePage          -> 过滤 contType=9 / trackArticleType=视频
//   /appapi/contentapi/nodeCont/app/channel/getContList -> 同上
(function () {
  var url = $request.url;
  var body = $response.body;
  if (!body) { $done({}); return; }
  var obj;
  try { obj = JSON.parse(body); } catch (e) { $done({}); return; }

  if (url.indexOf('/appapi/ai/aiConfig/get') !== -1) {
    if (obj && obj.data) {
      obj.data.aiAskSwitch = false;
      obj.data.olympicAskSwitch = false;
      obj.data.aiAvatarSwitch = false;
    }
    $done({ body: JSON.stringify(obj) });
    return;
  }

  function isVideo(item) {
    if (!item || typeof item !== 'object') return false;
    if (item.contType === 9) return true;
    if (item.trackArticleType === '视频') return true;
    return false;
  }

  function cleanList(list) {
    if (!Array.isArray(list)) return list;
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (isVideo(item)) continue;
      if (item && Array.isArray(item.childList)) {
        item.childList = cleanList(item.childList);
        if (item.childList.length === 0) continue;
      }
      out.push(item);
    }
    return out;
  }

  if (obj && obj.data && obj.data.pageInfo && Array.isArray(obj.data.pageInfo.list)) {
    obj.data.pageInfo.list = cleanList(obj.data.pageInfo.list);
  }
  $done({ body: JSON.stringify(obj) });
})();
