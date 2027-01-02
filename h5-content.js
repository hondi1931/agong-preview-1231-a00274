/* 原文来源：H5页面内容.docx。素材确认后填写相对于本页面的 src。 */
(() => {
  "use strict";

  const orchard = "屋企柑果园";
  const plantingLocation = "江门市新会区深吕村";

  // 多合伙人 × 三品种（二红 / 大红 / 冬后）档案预设。
  // 可通过链接参数切换，例如 ?partner=wuqi&type=erhong / dahong / donghou
  const partners = {
    wuqi: {
      applicantUnit: "新会屋企柑果园",
      customerName: "张老师",
      certificationUnit: "xxxxxxxx",
      inspectionAgency: "深圳中检联检测有限公司",
      orchardName: orchard,
      plantingLocation,
      freshWeight: "", // 专属藏客鲜果斤数（待提供后填入）
    },
  };

  const varieties = {
    erhong: {
      name: "二红柑",
      productVariety: "圈枝二红皮",
      batchCode: "20261118-006",
      storedAt: "20261128",
      stageDates: {}, // 各工序日期：{ harvest: "2026-11-18", transport: "2026-11-18", washing: "...", "sun-drying": "...", drying: "...", storage: "..." }
    },
    dahong: {
      name: "大红柑",
      productVariety: "圈枝大红皮",
      batchCode: "20261118-006",
      storedAt: "20261128",
      stageDates: {},
    },
    donghou: {
      name: "冬后柑",
      productVariety: "圈枝冬后皮",
      batchCode: "20261118-006",
      storedAt: "20261128",
      stageDates: {},
    },
  };

  const params = new URLSearchParams(window.location.search);
  const partnerKey = params.get("partner") || "wuqi";
  const rawType = (params.get("type") || params.get("variety") || "").trim().toLowerCase();
  const typeMap = { erhong: "erhong", "二红": "erhong", dahong: "dahong", "大红": "dahong", donghou: "donghou", "冬后": "donghou" };
  const activePartner = partners[partnerKey] || partners.wuqi;
  const activeVariety = varieties[typeMap[rawType] || "erhong"];

  // 后四道工序（清洗 / 生晒翻皮 / 陈皮干燥 / 水分达标入仓）基地地址，待提供后填入即可统一或分项生效。
  const processingBases = {
    washing: "",
    "sun-drying": "",
    drying: "",
    storage: "",
  };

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
    profiles: { partners, varieties },
    customer: {
      applicantUnit: activePartner.applicantUnit,
      name: activePartner.customerName,
      certificationUnit: activePartner.certificationUnit,
      inspectionAgency: activePartner.inspectionAgency,
    },
    // 仅供实拍图排版预览。照片已有独立 watermark 时优先使用其原始内容。
    stampPreview: {
      longitude: "113.1007°E", latitude: "22.4781°N", altitude: "3.6 米",
      address: "广东省江门市新会区三江镇深吕村",
      days: {
        "2026-12-15": { weather: "晴", wind: "东北风", temperatures: {12:21, 13:22, 14:23, 15:22, 16:21} },
        "2026-12-16": { weather: "晴", wind: "东北风", temperatures: {10:19, 11:20, 12:21} },
      },
    },
    planting: [
      { label: "批次编号", value: activeVariety.batchCode },
      { label: "种植基地", value: activePartner.plantingLocation },
      { label: "果园名称", value: activePartner.orchardName },
      { label: "土地性质", value: "茶枝柑专用" },
      { label: "树龄", value: "8年" },
      { label: "品种", value: "圈枝" },
      { label: "质量等级", value: "一等" },
      { label: "种植方式", value: "生态种植" },
      { label: "成熟度", value: activeVariety.name },
      { label: "鲜果斤数", value: activePartner.freshWeight },
      { label: "种植服务", value: "长盛农业技术部" },
    ],
    report: {
      title: "新会柑皮检测报告",
      verdict: "全部合格",
      subtitle: "深圳中检联权威检测 · 2026年12月出具",
      status: "全部合格",
      src: "./media/reports/AFSQG121566001C.pdf",
      highlights: [
        { label: "农残", value: "均未检出" },
        { label: "重金属", value: "安全达标" },
        { label: "检测机构", value: "国家认证" },
      ],
      details: [
        { label: "报告编号", value: "AFSQG121566001C" },
        { label: "检测机构", value: "深圳中检联检测有限公司" },
        { label: "机构资质", value: "CMA 202319002128 · CNAS L6287" },
        { label: "委托单位", value: "江门市新会区屋企柑果园" },
        { label: "送检样品", value: "2026年果园新皮" },
        { label: "检测日期", value: "2026-12-24 至 2026-12-30" },
        { label: "判定依据", value: "GH/T 1091-2014" },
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
      storedAt: activeVariety.storedAt,
      variety: activeVariety.productVariety,
      inspectionAgency: "深圳中检联检测有限公司",
      moisture: "13%",
      inspectionResult: "全部合格（农残未检出，重金属达标）",
    },
    // fieldPhotos 指向 field-catalog.js 的独立工序实拍，和 slots 中的当批凭证分开。
    processing: [
      {
        title: "采摘与运输",
        stages: [
          {
            id: "harvest",
            title: "摘果",
            date: activeVariety.stageDates.harvest || "",
            fieldPhotos: [8310, 8315, 8368, 8514, 8399],
            slots: [
              { label: "现场采摘 1", src: "" },
              { label: "现场采摘 2", src: "" },
              { label: "现场采摘 3", src: "" },
            ],
            watermark: watermark(orchard, activePartner.plantingLocation, true),
          },
          {
            id: "transport",
            title: "运输",
            date: activeVariety.stageDates.transport || "",
            fieldPhotos: [8212, 9058, 9062, 9064],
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
        stages: [
          {
            id: "washing",
            title: "清洗",
            site: processingBases.washing,
            date: activeVariety.stageDates.washing || "",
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
            site: processingBases["sun-drying"],
            date: activeVariety.stageDates["sun-drying"] || "",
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
            site: processingBases.drying,
            date: activeVariety.stageDates.drying || "",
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
            site: processingBases.storage,
            date: activeVariety.stageDates.storage || "",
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
