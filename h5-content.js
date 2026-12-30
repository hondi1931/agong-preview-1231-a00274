/* 原文来源：H5页面内容.docx。素材确认后填写相对于本页面的 src。 */
(() => {
  "use strict";

  const orchard = "屋企柑果园-阿公陈皮";
  const plantingLocation = "广东省江门市新会区深吕村";

  function watermark(site = "", location = "", showCoordinates = false) {
    const fields = [
      { label: "果园/加工场", value: site },
      { label: "时间", value: "" },
      { label: "天气", value: "" },
      { label: "温度", value: "" },
      { label: "地点", value: location },
    ];
    if (showCoordinates) {
      fields.push({ label: "经纬度", value: "" }, { label: "海拔", value: "" });
    }
    return fields;
  }

  window.agongH5Content = {
    customer: { name: "张老师" },
    // 仅供实拍图排版预览。深吕村附近的示意点和分时天气不写入照片或当批凭证。
    // 删除此配置即可停用模拟。照片已有独立 watermark 时优先使用其原始内容。
    stampPreview: {
      longitude: "113.1007°E", latitude: "22.4781°N", altitude: "3.6 米",
      address: "广东省江门市新会区三江镇深吕村",
      days: {
        "2026-12-15": { weather: "晴", wind: "东北风", temperatures: {12:21, 13:22, 14:23, 15:22, 16:21} },
        "2026-12-16": { weather: "多云", wind: "偏北风", temperatures: {10:18, 11:19, 12:20} },
      },
    },
    planting: [
      { label: "批次编号", value: "20261118-1128" },
      { label: "种植基地", value: plantingLocation },
      { label: "果园名称", value: "江门市新会区屋企柑果园" },
      { label: "土地性质", value: "水田地" },
      { label: "树龄", value: "8年" },
      { label: "品种", value: "圈枝" },
      { label: "质量等级", value: "一等" },
      { label: "种植方式", value: "绿色种植" },
      { label: "成熟度", value: "二红柑" },
      { label: "技术指导", value: "江门市新会区长盛农业技术部" },
    ],
    report: {
      title: "新会柑皮检测报告",
      verdict: "12 项检测全部合格",
      subtitle: "深圳中检联权威检测 · 2026年12月出具",
      status: "全部合格",
      src: "./media/reports/AFSQG121566001C.pdf",
      highlights: [
        { label: "11 项农残", value: "均未检出" },
        { label: "重金属铅", value: "安全达标" },
        { label: "检测机构", value: "国家认证" },
      ],
      details: [
        { label: "报告编号", value: "AFSQG121566001C" },
        { label: "检测机构", value: "深圳中检联检测有限公司" },
        { label: "机构资质", value: "CMA 202319002128 · CNAS L6287" },
        { label: "委托单位", value: "江门市新会区屋企柑果园（个体工商户）" },
        { label: "送检样品", value: "新会柑皮（350 克）" },
        { label: "检测日期", value: "2026-12-24 至 2026-12-30" },
        { label: "判定依据", value: "GH/T 1091-2014《代用茶》" },
      ],
      pages: [
        {
          label: "封面",
          title: "报告封面",
          src: "./media/reports/pages/AFSQG121566001C-page-1.png",
        },
        {
          label: "结论",
          title: "检测结论与盖章",
          src: "./media/reports/pages/AFSQG121566001C-page-3.png",
        },
        {
          label: "明细",
          title: "12 项检测结果",
          src: "./media/reports/pages/AFSQG121566001C-page-4.png",
        },
        {
          label: "说明",
          title: "机构说明",
          src: "./media/reports/pages/AFSQG121566001C-page-2.png",
        },
      ],
    },
    product: {
      storedAt: "",
      category: "",
      inspectionAgency: "深圳中检联检测有限公司",
      moisture: "",
      inspectionResult: "全部合格（农残未检出，重金属达标）",
    },
    // fieldPhotos 指向 field-catalog.js 的独立工序实拍，和 slots 中的当批凭证分开。
    processing: [
      {
        title: "采摘与运输",
        date: "2026年11月XX日-11月XX日",
        stages: [
          {
            id: "harvest",
            title: "摘果",
            fieldPhotos: [9004, 8995, 8368, 8514, 8399],
            slots: [
              { label: "现场采摘 1", src: "" },
              { label: "现场采摘 2", src: "" },
              { label: "现场采摘 3", src: "" },
            ],
            watermark: watermark(orchard, plantingLocation, true),
          },
          {
            id: "transport",
            title: "运输",
            fieldPhotos: [9051, 9076, 9044, 9074],
            slots: [
              { label: "从果园发车（含车牌号码）", kind: "photo", src: "" },
              { label: "到达加工场（含车牌号码）", kind: "photo", src: "" },
            ],
            watermark: watermark(orchard, "", true),
            sheet: { title: "加工场收货表格", status: "整理中", src: "" },
          },
        ],
      },
      {
        title: "加工与入仓",
        date: "2026年11月XX日-11月X日",
        stages: [
          {
            id: "washing",
            title: "清洗",
            fieldPhotos: [8776, 8794, 8845, 8805, 8848, 8754],
            slots: [
              { label: "清洗现场 1", kind: "photo", src: "" },
              { label: "清洗现场 2", kind: "photo", src: "" },
            ],
            watermark: watermark(),
            alternativeVideo: { label: "清洗视频", src: "" },
          },
          {
            id: "sun-drying",
            title: "阳光生晒软皮翻皮加工",
            fieldPhotos: [8442, 8457, 8614, 8697, 8877, 8866, 8870],
            slots: [
              { label: "阳光生晒 1", src: "" },
              { label: "阳光生晒 2", src: "" },
              { label: "阳光生晒 3", src: "" },
            ],
            watermark: watermark(),
          },
          {
            id: "drying",
            title: "陈皮干燥",
            fieldPhotos: [8936, 8943, 8954],
            slots: [
              { label: "进入烘干机器 1", src: "" },
              { label: "进入烘干机器 2", src: "" },
              { label: "进入烘干机器 3", src: "" },
            ],
            watermark: watermark(),
            sheet: { title: "生晒加工的表格", status: "整理中", src: "" },
          },
          {
            id: "storage",
            title: "水分达标入仓",
            fieldPhotos: [8889, 8912, 8900, 8883],
            slots: [
              { label: "入仓现场 1", src: "" },
              { label: "入仓现场 2", src: "" },
              { label: "入仓现场 3", src: "" },
            ],
            watermark: watermark(),
          },
        ],
      },
    ],
  };
})();
