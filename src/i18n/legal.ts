import type { Language } from "./messages";

export const legal = {
  tr: {
    noticeTitle: "Önemli bilgilendirme",
    noticeLead: "Yatırım tavsiyesi değildir.",
    notice: [
      "BistRadarAI, Borsa İstanbul'a ilişkin finansal verileri, teknik ve temel analizleri ve şirket bildirimlerini genel bilgi ve araştırma amacıyla sunar. Kişiselleştirilmiş yatırım danışmanlığı, alım veya satım tavsiyesi, emir iletimi ya da portföy yönetimi hizmeti sunmaz.",
      "Otomatik hesaplamalar, yazılım ve üçüncü taraf veri kaynakları hata içerebilir; veriler eksik, gecikmeli, güncel olmayan veya yanlış olabilir. Skorlar ve geçmiş performans gelecekteki sonuçları garanti etmez.",
      "Yatırımlar zarar riski taşır ve anaparanın bir kısmı ya da tamamı kaybedilebilir. Karar vermeden önce bilgileri resmî kaynaklardan doğrulayın, kendi mali durumunuzu ve risklerinizi değerlendirin. Gerektiğinde yetkili yatırım danışmanlarına başvurun.",
      "Uygulama sonuçları tek başına yatırım kararı için yeterli değildir. Bu bilgilendirme kanundan doğan haklarınızı veya zorunlu sorumlulukları ortadan kaldırmaz.",
    ],
    acknowledge: "Anladım",
    aboutTitle: "BistRadarAI hakkında",
    purposeTitle: "Uygulamanın amacı",
    purpose: "BistRadarAI, Borsa İstanbul şirketlerine ilişkin teknik ve temel göstergeleri, strateji taramalarını ve KAP bildirimlerini düzenli bir biçimde bir araya getiren bir finansal veri araştırma aracıdır. Amacı, verileri anlaşılır ve karşılaştırılabilir bir katalog halinde sunmaktır.",
    futureTitle: "Gelecek planımız",
    future: "İlerleyen sürümlerde gerekli kullanım izinleri ve lisanslar alındığında Türkiye ve dünya finans haberlerine yönlendiren bir haber portalı eklenmesi planlanmaktadır. Böylece uygulama finansal verileri, şirket bildirimlerini ve haber kaynaklarını tek bir katalogda sunan kapsamlı bir araştırma aracına dönüşecektir. Haber portalı şu anda ilk sürümde etkin değildir.",
    yahooAttribution: "Teknik analizlerde ve piyasa endekslerinde Yahoo Finance kaynaklı veriler kullanılabilir.",
    sourceTitle: "Veri kaynakları",
    source: "Veriler üçüncü taraf kaynaklardan elde edilebilir. Kaynağın resmî yayınını kontrol edin; kaynaklara erişim ve veri güncelliği değişebilir. Bildirimlerin orijinal dili korunur.",
  },
  en: {
    noticeTitle: "Important information",
    noticeLead: "Not investment advice.",
    notice: [
      "BistRadarAI provides financial data, technical and fundamental analysis, and company disclosures relating to Borsa Istanbul for general information and research. It does not provide personalised investment advice, buy or sell recommendations, order execution or portfolio management.",
      "Automated calculations, software and third-party data sources may contain errors. Data may be incomplete, delayed, outdated or inaccurate. Scores and past performance do not guarantee future results.",
      "Investments involve risk, including the loss of some or all of your capital. Verify information against official sources, consider your own financial circumstances and risks before making decisions, and seek an authorised investment adviser where appropriate.",
      "App results alone are not sufficient for investment decisions. This notice does not remove statutory rights or mandatory responsibilities.",
    ],
    acknowledge: "I understand",
    aboutTitle: "About BistRadarAI",
    purposeTitle: "Purpose of the app",
    purpose: "BistRadarAI is a financial research tool that organises technical and fundamental indicators, strategy scans and KAP disclosures for Borsa Istanbul companies. It aims to present data in an understandable and comparable catalogue.",
    futureTitle: "Our plans",
    future: "Future releases are planned to include a news portal linking to financial news from Türkiye and around the world, subject to obtaining the necessary permissions and licences. The goal is a comprehensive research tool bringing financial data, company disclosures and news sources together in one catalogue. The news portal is not currently enabled in the initial release.",
    yahooAttribution: "Technical analyses and market indices may use data sourced from Yahoo Finance.",
    sourceTitle: "Data sources",
    source: "Data may originate from third-party sources. Check the original official publications; source availability and data freshness may vary. Disclosures remain in their original language.",
  },
} satisfies Record<Language, { noticeTitle: string; noticeLead: string; notice: string[]; acknowledge: string; aboutTitle: string; purposeTitle: string; purpose: string; futureTitle: string; future: string; sourceTitle: string; source: string; yahooAttribution: string }>;
