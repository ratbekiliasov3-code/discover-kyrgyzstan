import { merge } from "@/lib/fallback";
import en, { type Dict } from "./en";

/** Simplified Chinese: the main navigation, categories and home page. Everything else shows English until it is translated. */
const zh = merge<Dict>(en, {
  meta: { title: "发现吉尔吉斯斯坦：旅行、住宿与向导", desc: "向经过验证的当地主人预订吉尔吉斯斯坦的旅行团、毡房营地、酒店、向导和接送服务。" },
  tagline: "一个国家，一个旅行平台。",
  nav: { tripsShort: "行程", bookings: "我的行程", explore: "探索", planner: "行程规划", business: "商家入驻", saved: "收藏", login: "登录", register: "注册", logout: "退出", dashboard: "控制台", language: "语言" },
  cats: { tour: "旅行团", stay: "住宿", guide: "向导", transfer: "接送", exp: "体验", rent: "租赁" },
  catsPlural: { tour: "旅行团", stay: "住宿", guide: "向导", transfer: "接送", exp: "体验", rent: "租赁" },
  regions: { all: "全吉尔吉斯斯坦", "issyk-kul": "伊塞克湖与卡拉科尔", naryn: "纳伦与松克尔湖", "jalal-abad": "阿尔斯兰博布", chuy: "比什凯克" },
  regionShort: { "issyk-kul": "伊塞克湖", naryn: "纳伦", "jalal-abad": "贾拉拉巴德", chuy: "楚河" },
  units: { per_person: "每人", per_night: "每晚", per_day: "每天", per_car: "每辆车", per_hour: "每小时", per_group: "每团" },
  months: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
  common: { save: "保存", sample: "原型示例数据。", total: "合计", allYear: "全年" },
  home: { h1: "吉尔吉斯斯坦全境的旅行、住宿与向导", sub: "经过验证的当地主人，整趟旅行一站搞定。", everything: "全部", search: "搜索", where: "目的地", what: "类型", when: "时间", travellers: "人数" },
});
export default zh;
