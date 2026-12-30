// 澎湃新闻净化（Egern 版）：过滤信息流视频新闻
export default async function (ctx) {
  const url = ctx.request.url;
  let obj;
  try {
    obj = await ctx.response.json();
  } catch (e) {
    return;
  }
  if (!obj || !obj.data) return;

  if (url.includes('/appapi/ai/aiConfig/get')) {
    obj.data.aiAskSwitch = false;
    obj.data.olympicAskSwitch = false;
    obj.data.aiAvatarSwitch = false;
    return { body: obj };
  }

  const isVideo = (item) =>
    item && typeof item === 'object' &&
    (item.contType === 9 || item.trackArticleType === '视频');

  const cleanList = (list) => {
    if (!Array.isArray(list)) return list;
    const out = [];
    for (const item of list) {
      if (isVideo(item)) continue;
      if (item && Array.isArray(item.childList)) {
        item.childList = cleanList(item.childList);
        if (item.childList.length === 0) continue;
      }
      out.push(item);
    }
    return out;
  };

  if (obj.data.pageInfo && Array.isArray(obj.data.pageInfo.list)) {
    obj.data.pageInfo.list = cleanList(obj.data.pageInfo.list);
  }
  return { body: obj };
}
