export type ActualProductSeed = {
  slug: string;
  brand: string;
  displayBrand?: string;
  name: string;
  concentration: string;
  volumeMl: number;
  marketedGender: string;
  identityStatus?: string;
  scentProfile: string[];
  topNotes: string[];
  middleNotes: string[];
  baseNotes: string[];
  shortDescription: string;
  description: string;
  suitableFor: string[];
  occasions: string[];
  recommendedWeather: string[];
  priceMmk: number;
  imageReference: string | null;
  researchSource: string;
};

/**
 * Owner-approved Phase 2.1 catalog research. This file is import input only;
 * Neon remains the runtime source of truth and future admin edits must not be
 * overwritten by the normal development seed.
 */
export const actualProducts: ActualProductSeed[] = [
  {
    slug: "rasasi-hawas-ice-edp",
    brand: "Rasasi",
    name: "Hawas Ice",
    concentration: "Eau de Parfum",
    volumeMl: 10,
    marketedGender: "Men",
    scentProfile: ["Fresh", "Aquatic", "Fruity", "Aromatic", "Woody"],
    topNotes: ["Apple", "Italian Lemon", "Sicilian Bergamot", "Star Anise"],
    middleNotes: ["Plum", "Orange Blossom", "Cardamom"],
    baseNotes: ["Musk", "Amber", "Driftwood", "Moss"],
    shortDescription: "အေးမြလန်းဆန်းသော သစ်သီးရနံ့နှင့် ရေပြင်ရနံ့တို့ ပေါင်းစပ်ထားသည့် နေ့စဉ်သုံးရန် သင့်တော်သော ရေမွှေးတစ်မျိုး။",
    description: `Hawas Ice သည် အေးမြလန်းဆန်းပြီး သန့်ရှင်းသပ်ရပ်သော ရနံ့မျိုးကို နှစ်သက်သူများအတွက် သင့်တော်သည့် ရေမွှေးတစ်မျိုးဖြစ်ပါသည်။

စတင်ဖြန်းလိုက်သောအခါ ပန်းသီး၊ အီတလီသံပုရာနှင့် Bergamot တို့၏ လတ်ဆတ်သော သစ်သီးရနံ့များကို ခံစားရနိုင်ပါသည်။ နာနတ်ပွင့်၏ အနည်းငယ်စူးရှသော ရနံ့က အစပိုင်းရနံ့ကို ပိုမိုထူးခြားစေပါသည်။

အချိန်အနည်းငယ်ကြာလာသောအခါ ဇီးသီး၏ ချိုမြမှု၊ လိမ္မော်ပန်း၏ နူးညံ့မှုနှင့် ဖာလာစေ့၏ မွှေးကြိုင်သော ရနံ့များ ပေါင်းစပ်လာပါသည်။ အေးမြသောရနံ့ထဲတွင် ချိုမြမှုအနည်းငယ်ပါဝင်သဖြင့် ရနံ့မှာ ခြောက်သွေ့လွန်းခြင်းမရှိဘဲ သွက်လက်လန်းဆန်းသော ခံစားချက်ကို ရရှိစေနိုင်ပါသည်။

နောက်ဆုံးတွင် Musk၊ Amber၊ Driftwood နှင့် Moss တို့၏ သန့်ရှင်းနွေးထွေးပြီး သဘာဝဆန်သော ရနံ့များ ကျန်ရှိလာပါသည်။

မြန်မာနိုင်ငံကဲ့သို့ ပူအိုက်သော ရာသီဥတုတွင် အသုံးပြုရန် ရွေးချယ်နိုင်ပြီး နေ့စဉ်ကျောင်းသွားခြင်း၊ ရုံးသွားခြင်းနှင့် အပြင်ထွက်ခြင်းတို့အတွက် လိုက်ဖက်ပါသည်။`,
    suitableFor: ["အေးမြလန်းဆန်းသော ရနံ့ကြိုက်သူများ", "သစ်သီးရနံ့နှင့် Aquatic ရနံ့နှစ်သက်သူများ", "နေ့စဉ်သုံး ရေမွှေးရှာဖွေနေသူများ", "ပူအိုက်သောရာသီတွင် လတ်ဆတ်သောရနံ့မျိုး အသုံးပြုလိုသူများ"],
    occasions: ["Daily Use", "Office", "University", "Casual Outing"],
    recommendedWeather: ["Warm", "Hot"],
    priceMmk: 30000,
    imageReference: "/products/rasasi-hawas-ice-edp.jpg",
    researchSource: "https://rasasionline.com/collections/long-lasting-perfumes/products/hawas-ice",
  },
  {
    slug: "afnan-9pm-edp",
    brand: "Afnan",
    name: "9 PM",
    concentration: "Eau de Parfum",
    volumeMl: 10,
    marketedGender: "Men",
    scentProfile: ["Sweet", "Vanilla", "Warm Spicy", "Amber", "Fruity"],
    topNotes: ["Bergamot", "Lavandin", "Cinnamon", "Apple"],
    middleNotes: ["Lily of the Valley (Muguet)", "Orange Blossom"],
    baseNotes: ["Patchouli", "Amber", "Vanilla", "Tonka Bean"],
    shortDescription: "Vanilla နှင့် သစ်သီးရနံ့တို့၏ ချိုမြနွေးထွေးမှုကို ခံစားနိုင်သည့် ညနေခင်းနှင့် ပွဲလမ်းသဘင်များအတွက် လိုက်ဖက်သော ရေမွှေး။",
    description: `Afnan 9 PM သည် ချိုမြနွေးထွေးပြီး ထင်ရှားသော ရနံ့မျိုးကို နှစ်သက်သူများအတွက် ရွေးချယ်နိုင်သည့် ရေမွှေးတစ်မျိုးဖြစ်ပါသည်။

အစပိုင်းတွင် ပန်းသီး၏ ချိုမြသောရနံ့၊ Bergamot ၏ လန်းဆန်းမှု၊ Lavandin ၏ မွှေးကြိုင်မှုနှင့် သစ်ကြံပိုးခေါက်၏ နွေးထွေးမှုတို့ကို ခံစားရနိုင်ပါသည်။

အလယ်ပိုင်းတွင် လိမ္မော်ပန်းနှင့် Lily of the Valley ပန်းတို့၏ နူးညံ့သော ရနံ့များ ပေါင်းစပ်လာပြီး အစပိုင်း၏ ချိုမြစူးရှမှုကို ဟန်ချက်ညီစေပါသည်။

ရနံ့တည်ငြိမ်လာသောအခါ Vanilla နှင့် Tonka Bean တို့၏ ချိုမြနူးညံ့သော ရနံ့များ ပိုမိုထင်ရှားလာပါသည်။ Amber ၏ နွေးထွေးမှုနှင့် Patchouli ၏ သဘာဝဆန်သော ရနံ့တို့က ရေမွှေး၏ အခြေခံရနံ့ကို ပိုမိုနက်ရှိုင်းစေပါသည်။

Fresh ရနံ့သက်သက်ထက် ချိုမြပြီး နွေးထွေးသော ရနံ့မျိုးကို ကြိုက်နှစ်သက်သူများအတွက် သင့်တော်ပါသည်။ ညဘက်လည်ပတ်ခြင်း၊ ချစ်သူနှင့်တွေ့ဆုံခြင်းနှင့် ပွဲလမ်းသဘင်များတွင် ရွေးချယ်အသုံးပြုနိုင်ပါသည်။`,
    suitableFor: ["Vanilla နှင့် Sweet ရနံ့ကြိုက်သူများ", "နွေးထွေးပြီး ထင်ရှားသောရနံ့ နှစ်သက်သူများ", "ညဘက်အသုံးပြုရန် ရေမွှေးရှာဖွေနေသူများ"],
    occasions: ["Date Night", "Party", "Dinner", "Night Out"],
    recommendedWeather: ["Cool", "Rainy", "Evening"],
    priceMmk: 36000,
    imageReference: "/products/afnan-9pm-edp.jpg",
    researchSource: "https://afnan.com/products/9-pm",
  },
  {
    slug: "versace-eros-flame-edp",
    brand: "Versace",
    name: "Eros Flame",
    concentration: "Eau de Parfum",
    volumeMl: 10,
    marketedGender: "Men",
    scentProfile: ["Citrus", "Warm Spicy", "Woody", "Amber", "Vanilla"],
    topNotes: ["Chinotto Accord", "Madagascar Black Pepper"],
    middleNotes: ["Wild Rosemary", "Pepperwood"],
    baseNotes: ["Patchouli Coeur Orpur", "Haitian Vetiver", "Vanilla"],
    shortDescription: "လန်းဆန်းသော Citrus ရနံ့၊ စူးရှနွေးထွေးသော ငရုတ်ကောင်းရနံ့နှင့် သစ်သားရနံ့တို့ ပေါင်းစပ်ထားသည့် ရေမွှေး။",
    description: `Versace Eros Flame သည် လန်းဆန်းမှုနှင့် နွေးထွေးမှု၊ ချိုမြမှုနှင့် စူးရှမှုတို့ကို ပေါင်းစပ်ထားသော ရနံ့မျိုးဖြစ်ပါသည်။

စတင်ဖြန်းလိုက်သောအခါ Chinotto ဟုခေါ်သော Citrus မျိုးနွယ်ဝင် ရနံ့နှင့် Madagascar ငရုတ်ကောင်းနက်၏ စူးရှသောရနံ့တို့ကို ခံစားရနိုင်ပါသည်။ ထိုရနံ့များက လန်းဆန်းပြီး နွေးထွေးသော အစပိုင်းခံစားချက်ကို ပေးစွမ်းနိုင်ပါသည်။

အလယ်ပိုင်းတွင် Wild Rosemary ၏ မွှေးကြိုင်သော အရွက်သင်းရနံ့နှင့် Pepperwood ၏ စူးရှသစ်သားဆန်သော ရနံ့တို့ ပေါ်ထွက်လာပါသည်။

နောက်ဆုံးတွင် Patchouli၊ Haitian Vetiver နှင့် Vanilla တို့ ပေါင်းစပ်လာပြီး သစ်သားရနံ့နှင့် နူးညံ့ချိုမြသော ရနံ့တို့ကို ခံစားရနိုင်ပါသည်။ လန်းဆန်းသော အစပိုင်းရနံ့မှ နွေးထွေးသည့် အခြေခံရနံ့သို့ ပြောင်းလဲသွားခြင်းသည် Eros Flame ၏ ထူးခြားချက်တစ်ခုဖြစ်ပါသည်။

Citrus ရနံ့ကို နှစ်သက်သော်လည်း ပိုမိုနက်ရှိုင်းပြီး နွေးထွေးသော ရနံ့မျိုး အသုံးပြုလိုသူများအတွက် သင့်တော်ပါသည်။ ညစာစားပွဲ၊ ချစ်သူနှင့်တွေ့ဆုံခြင်းနှင့် အထူးအခမ်းအနားများတွင် ရွေးချယ်အသုံးပြုနိုင်ပါသည်။`,
    suitableFor: ["Citrus နှင့် Woody ရနံ့ကြိုက်သူများ", "နွေးထွေးစူးရှသော ရနံ့နှစ်သက်သူများ", "အထူးအခမ်းအနားများအတွက် ရေမွှေးရှာဖွေနေသူများ"],
    occasions: ["Date Night", "Dinner", "Special Events", "Night Out"],
    recommendedWeather: ["Cool", "Mild", "Evening"],
    priceMmk: 45000,
    imageReference: "/products/versace-eros-flame-edp.jpg",
    researchSource: "https://www.versace.com/us/en/men/accessories/fragrances-body-care/eros-flame/SET_Fragrances_ErosFlame.html",
  },
  {
    slug: "ysl-y-edp",
    brand: "Yves Saint Laurent",
    displayBrand: "YSL",
    name: "Y Eau de Parfum",
    concentration: "Eau de Parfum",
    volumeMl: 10,
    marketedGender: "Men",
    identityStatus: "Provisional EDP variant pending owner confirmation",
    scentProfile: ["Fresh", "Aromatic", "Woody", "Fruity"],
    topNotes: ["Apple", "Ginger", "Bergamot"],
    middleNotes: ["Sage", "Juniper Berries", "Geranium"],
    baseNotes: ["Amberwood", "Tonka Bean", "Cedar", "Vetiver", "Olibanum"],
    shortDescription: "လတ်ဆတ်သန့်ရှင်းသော ရနံ့နှင့် နွေးထွေးသည့် သစ်သားရနံ့တို့ ပေါင်းစပ်ထားသော စွယ်စုံသုံး ရေမွှေး။",
    description: `Yves Saint Laurent Y Eau de Parfum သည် လန်းဆန်းသန့်ရှင်းသော ရနံ့နှင့် နက်ရှိုင်းသော သစ်သားရနံ့တို့ကို ဟန်ချက်ညီစွာ ပေါင်းစပ်ထားသည့် ရေမွှေးတစ်မျိုးဖြစ်ပါသည်။

စတင်ဖြန်းလိုက်သောအခါ ပန်းသီး၏ လတ်ဆတ်ချိုမြမှု၊ Bergamot ၏ Citrus ရနံ့နှင့် ဂျင်း၏ အနည်းငယ်စူးရှသော ရနံ့တို့ကို ခံစားရနိုင်ပါသည်။

အလယ်ပိုင်းတွင် Sage၊ Juniper Berries နှင့် Geranium တို့၏ မွှေးကြိုင်သော အရွက်သင်းရနံ့များ ပေါင်းစပ်လာပါသည်။ ထိုရနံ့များကြောင့် သန့်ရှင်းသပ်ရပ်ပြီး ခေတ်မီသော ခံစားချက်မျိုးကို ရရှိစေနိုင်ပါသည်။

ရနံ့တည်ငြိမ်လာသောအခါ Amberwood၊ Cedar နှင့် Vetiver တို့၏ သစ်သားရနံ့များ ပေါ်ထွက်လာပြီး Tonka Bean ၏ ချိုမြနွေးထွေးမှုနှင့် Olibanum ၏ မွှေးကြိုင်သော သစ်စေးရနံ့တို့က ပိုမိုနက်ရှိုင်းစေပါသည်။

ရုံးသွားခြင်း၊ အစည်းအဝေးတက်ရောက်ခြင်း၊ နေ့စဉ်အပြင်သွားခြင်းတို့အတွက် ရွေးချယ်နိုင်သလို ညနေခင်းတွေ့ဆုံမှုများတွင်လည်း အသုံးပြုနိုင်ပါသည်။ ရနံ့တစ်မျိုးတည်းကို အချိန်အမျိုးမျိုးတွင် အသုံးပြုလိုသူများအတွက် သင့်တော်ပါသည်။`,
    suitableFor: ["လတ်ဆတ်သန့်ရှင်းသော ရနံ့ကြိုက်သူများ", "Aromatic နှင့် Woody ရနံ့နှစ်သက်သူများ", "ရုံးသုံးနှင့် နေ့စဉ်သုံး ရေမွှေးရှာဖွေနေသူများ", "စွယ်စုံအသုံးပြုနိုင်သော ရေမွှေးမျိုး လိုချင်သူများ"],
    occasions: ["Daily Use", "Office", "Meeting", "Date"],
    recommendedWeather: ["Most Seasons"],
    priceMmk: 63000,
    imageReference: "/products/ysl-y-edp.jpg",
    researchSource: "https://www.yslbeauty.com/int/fragrance/fragrance-for-him/y/y--eau-de-parfum/3614272050358.html\nhttps://www.fragrantica.com/perfume/Yves-Saint-Laurent/Y-Eau-de-Parfum-50757.html",
  },
  {
    slug: "jpg-le-male-le-parfum",
    brand: "Jean Paul Gaultier",
    displayBrand: "JPG",
    name: "Le Male Le Parfum",
    concentration: "Eau de Parfum Intense",
    volumeMl: 10,
    marketedGender: "Men",
    scentProfile: ["Warm Spicy", "Vanilla", "Powdery", "Amber", "Woody"],
    topNotes: ["Cardamom"],
    middleNotes: ["Lavender", "Iris"],
    baseNotes: ["Vanilla"],
    shortDescription: "ဖာလာစေ့၏ နွေးထွေးသောရနံ့၊ Lavender နှင့် Iris တို့၏ နူးညံ့မှု၊ Vanilla ၏ ချိုမြမှုတို့ ပေါင်းစပ်ထားသည့် ခန့်ညားတည်ငြိမ်သော ရေမွှေး။",
    description: `Jean Paul Gaultier Le Male Le Parfum သည် နွေးထွေးနူးညံ့ပြီး ခန့်ညားတည်ငြိမ်သော ရနံ့မျိုးကို နှစ်သက်သူများအတွက် သင့်တော်သည့် Eau de Parfum Intense ရေမွှေးတစ်မျိုးဖြစ်ပါသည်။

စတင်ဖြန်းလိုက်သောအခါ ဖာလာစေ့၏ နွေးထွေးပြီး အနည်းငယ်စူးရှသော မွှေးရနံ့ကို ခံစားရနိုင်ပါသည်။ ချိုမြလွန်းခြင်းမရှိဘဲ နောက်ပိုင်းပေါ်ထွက်လာမည့် နူးညံ့သောရနံ့အတွက် အစပျိုးပေးပါသည်။

အလယ်ပိုင်းတွင် Lavender ၏ မွှေးကြိုင်သန့်ရှင်းသော ရနံ့နှင့် Iris ၏ နူးညံ့ပြီး ပေါင်ဒါမှုန့်သင်းသကဲ့သို့ ခံစားရသော ရနံ့တို့ ပေါင်းစပ်လာပါသည်။ ထိုရနံ့များက ရေမွှေးကို သပ်ရပ်ပြီး တည်ငြိမ်သော အသွင်တစ်မျိုး ရရှိစေနိုင်ပါသည်။

နောက်ဆုံးတွင် Vanilla ၏ ချိုမြနွေးထွေးသော ရနံ့က ပိုမိုထင်ရှားလာပြီး နူးညံ့သော အခြေခံရနံ့ကို ဖန်တီးပေးပါသည်။

ရနံ့အနေဖြင့် ချိုမြမှုပါဝင်သော်လည်း ဖာလာစေ့နှင့် Iris တို့၏ ရနံ့များကြောင့် Vanilla ရနံ့သက်သက်ထက် ပိုမိုနက်ရှိုင်းသော ခံစားချက်မျိုး ရရှိနိုင်ပါသည်။

ခန့်ညားသပ်ရပ်သော ဝတ်စားဆင်ယင်မှုနှင့် လိုက်ဖက်သည့် ရနံ့မျိုးကို ရှာဖွေနေသူများ၊ ညစာစားပွဲနှင့် ချစ်သူနှင့်တွေ့ဆုံမှုများအတွက် ရွေးချယ်အသုံးပြုလိုသူများအတွက် သင့်တော်ပါသည်။`,
    suitableFor: ["Vanilla နှင့် Warm Spicy ရနံ့ကြိုက်သူများ", "နူးညံ့သော Powdery ရနံ့နှစ်သက်သူများ", "ခန့်ညားတည်ငြိမ်သော ရနံ့မျိုး အသုံးပြုလိုသူများ", "ညနေခင်းနှင့် အထူးအခမ်းအနားများအတွက် ရေမွှေးရှာဖွေနေသူများ"],
    occasions: ["Date Night", "Formal Events", "Dinner", "Evening Wear"],
    recommendedWeather: ["Cool", "Rainy", "Evening"],
    priceMmk: 60000,
    imageReference: "/products/jpg-le-male-le-parfum.jpg",
    researchSource: "https://www.jeanpaulgaultier.com/ww/en/p/range-le-male/le-male-le-parfum-eau-de-parfum-intense-000000000065156533",
  },
];
