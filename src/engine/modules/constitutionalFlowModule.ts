// ============================================================================
// OdenOS Grundlag — Deterministisk konstitutionell flödesmotor (RF / TF / YGL / OSL)
// Normhierarki: Grundlag först (RF → TF/YGL → grundlagsgrundade undantag i OSL).
// 100 % saklig svensk statsrätt, författningshistoria (TF 1766 / RF 1772) och
// deterministisk black-box-verifiering (Testmatris v1.0).
// ============================================================================

export type ConstitutionalTag =
  | 'SOURCE'
  | 'INPUT'
  | 'ACCESS'
  | 'BOUNDARY'
  | 'EXCEPTION'
  | 'IDENTITY'
  | 'RESPONSIBILITY'
  | 'REVIEW'
  | 'SANCTION'
  | 'FEEDBACK';

export type RootTraceStatus = 'INHERITED' | 'MODIFIED' | 'ADDED' | 'REPEALED';

export interface StatuteReference {
  code: 'RF' | 'TF' | 'YGL' | 'OSL' | 'JO_INSTR' | 'TF_1766' | 'RF_1772';
  title: string;
  sfsOrDate: string;
  tier: 'Grundlag' | 'Grundlagsgrundad lag' | 'Riksdagsinstruktion' | 'Historisk grundlag';
  summary: string;
}

export interface NormHierarchyLevel {
  level: 1 | 2 | 3;
  name: string;
  statutes: string;
  keyProvisions: string[];
  rule: string;
}

export interface HistoricalMilestone {
  id: string;
  year: string;
  title: string;
  status: RootTraceStatus;
  statute: string;
  summary: string;
  impactOnFlow: string;
}

export interface RootTracePort {
  id: string;
  port: string;
  modernRef: string;
  origin1766: string;
  break1772: string;
  restoration1809Plus: string;
  status: RootTraceStatus;
  note: string;
}

export interface ChapterMapNode {
  statute: 'TF' | 'YGL';
  chapter: number;
  title: string;
  primaryTag: ConstitutionalTag;
  secondaryTags: ConstitutionalTag[];
  keyRefs: string;
  flowRole: string;
  rootStatus: RootTraceStatus;
}

export interface ParagraphPortNode {
  id: string;
  port: string;
  statute: 'RF' | 'TF' | 'YGL' | 'OSL';
  ref: string;
  tag: ConstitutionalTag;
  loop: 'Loop A' | 'Loop B' | 'Loop C' | 'Loop D' | 'Loop E' | 'Loop F';
  summary: string;
  rootStatus: RootTraceStatus;
}

// ----------------------------------------------------------------------------
// 1. Författningar & Normhierarki (Grundlag först)
// ----------------------------------------------------------------------------

export const CONSTITUTIONAL_STATUTES: StatuteReference[] = [
  {
    code: 'RF',
    title: 'Regeringsformen',
    sfsOrDate: 'SFS 1974:152',
    tier: 'Grundlag',
    summary:
      'Överordnad statsrättslig ram: folksuveränitet (1:1), saklighet och opartiskhet (1:9), fri- och rättigheter (2 kap.), EU-överlåtelse (10:6), lagprövning (11:14, 12:10) samt KU och JO (13 kap.).',
  },
  {
    code: 'TF',
    title: 'Tryckfrihetsförordningen',
    sfsOrDate: 'SFS 1949:105 (efter SFS 2018:1801)',
    tier: 'Grundlag',
    summary:
      '14 kapitel som reglerar tryckta skrifter, censurförbud, exklusivitetsprincip, meddelarfrihet, anonymitetsskydd, allmänna handlingars offentlighet (2 kap.) och särskild rättegångsordning med jury och JK.',
  },
  {
    code: 'YGL',
    title: 'Yttrandefrihetsgrundlagen',
    sfsOrDate: 'SFS 1991:1469',
    tier: 'Grundlag',
    summary:
      '11 kapitel som speglar TF:s skyddsprinciper för ljudradio, tv, filmer, tekniska upptagningar samt vissa databaser och webbplatser med grundlagsskydd (YGL 1:4).',
  },
  {
    code: 'OSL',
    title: 'Offentlighets- och sekretesslagen',
    sfsOrDate: 'SFS 2009:400',
    tier: 'Grundlagsgrundad lag',
    summary:
      'Samlad undantagslag enligt TF 2:2 för sekretessgrunder, skaderekvisit, jämställda organ (2:3–4), rätt till skriftligt avslagsbeslut (6:3) och sekretessbrytande regler/förbehåll (10 kap.).',
  },
  {
    code: 'JO_INSTR',
    title: 'Lag med instruktion för Riksdagens ombudsmän',
    sfsOrDate: 'SFS 2023:499',
    tier: 'Riksdagsinstruktion',
    summary:
      'Preciserar JO:s tillsyn över laglighet, saklighet och opartiskhet samt fastställer att regeringen och enskilda statsråd är undantagna från JO:s tillsyn.',
  },
  {
    code: 'TF_1766',
    title: '1766 års tryckfrihetsförordning',
    sfsOrDate: '2 december 1766',
    tier: 'Historisk grundlag',
    summary:
      'Världens första grundlagsskyddade tryckfrihets- och offentlighetslag: avskaffade förhandscensuren (utom teologi), införde offentlighetsprincipen (§§ 6–11) och efterhandsansvar.',
  },
  {
    code: 'RF_1772',
    title: '1772 års regeringsform',
    sfsOrDate: '21 augusti 1772',
    tier: 'Historisk grundlag',
    summary:
      'Gustav III:s statskupp; § 39 upphävde alla som grundlag ansedda stadgar tillkomna efter 1680, vilket slog ut TF 1766:s grundlagsstatus tills systemet återställdes 1809–1812.',
  },
];

export const CONSTITUTIONAL_HIERARCHY: NormHierarchyLevel[] = [
  {
    level: 1,
    name: 'Nivå 1 · Överordnad statsrätt (RF)',
    statutes: 'Regeringsformen (SFS 1974:152)',
    keyProvisions: [
      'RF 1:1 (All offentlig makt utgår från folket; lagbundenhet)',
      'RF 1:9 (Saklighet och opartiskhet)',
      'RF 2:1 (Grundläggande fri- och rättigheter)',
      'RF 10:6 (Överlåtelse av beslutanderätt inom EU)',
      'RF 11:14 & 12:10 (Lagprövning — föreskrift som strider mot grundlag får ej tillämpas)',
      'RF 13:1–3 (KU) & RF 13:6 (JO)',
    ],
    rule: 'Grundlagen kontrolleras alltid först. Strider en lägre föreskrift mot grundlag ska den åsidosättas vid tillämpning.',
  },
  {
    level: 2,
    name: 'Nivå 2 · Medie- och offentlighetsgrundlagar (TF & YGL)',
    statutes: 'Tryckfrihetsförordningen (kap. 1–14) & Yttrandefrihetsgrundlagen (kap. 1–11)',
    keyProvisions: [
      'TF 1:1, 1:7–10 & YGL 1:1, 1:10–15 (Ändamål, meddelarfrihet, censurförbud, exklusivitet)',
      'TF 2:1–19 (Handlingsoffentlighet, begränsningsport, handlingsklassificering, anonymitet, överklagande)',
      'TF 3 kap. & YGL 2 kap. (Anonymitetsskydd och efterforskningsförbud)',
      'TF 7 kap., 9 kap., 12 kap. (Brottskatalog, JK-tillsyn/åtal och juryprövning)',
    ],
    rule: 'Inom TF/YGL:s tillämpningsområde gäller exklusivitetsprincipen: ingripanden och ansvar kräver uttryckligt stöd i grundlagen.',
  },
  {
    level: 3,
    name: 'Nivå 3 · Grundlagsgrundade undantag och verkställighet',
    statutes: 'OSL (SFS 2009:400) & JO-instruktionen (SFS 2023:499)',
    keyProvisions: [
      'TF 2:2 → OSL (Sekretess får bara byggas inom de sju grundlagsangivna intressekategorierna)',
      'OSL 2:3–4 (Kommunala bolag och organ i bilagan jämställda med myndighet)',
      'OSL 6:3 (Rätt till skriftligt myndighetsbeslut före domstolsprövning)',
      'OSL 10 kap. (Sekretessbrytande regler och förbehåll enligt 10:14)',
    ],
    rule: 'Vanlig lag (inkl. Brottsbalken) prövas aldrig före grundlagens spärrar. Utan grundlagsstöd faller begränsningen.',
  },
];

// ----------------------------------------------------------------------------
// 2. Loop A — ROOT-TRACE (Idag → 1766 & RF 1772)
// ----------------------------------------------------------------------------

export const ROOT_TRACE_TIMELINE: HistoricalMilestone[] = [
  {
    id: 'ms-today',
    year: 'Idag',
    title: 'Gällande grundlagsarkitektur (RF / TF / YGL / OSL)',
    status: 'MODIFIED',
    statute: 'SFS 1974:152 · 1949:105 (2018:1801) · 1991:1469 · 2009:400',
    summary:
      'Moderniserad kapitel- och paragrafstruktur (bl.a. 2018 års omnumrering i TF/YGL) med samlad sekretesslag i OSL och aktiv lagprövning.',
    impactOnFlow: 'Hela Loop B–F körs mot gällande paragrafnummer men ärver sin grundprincip från 1766 och kontrollarkitekturen från 1809.',
  },
  {
    id: 'ms-2011',
    year: '2011',
    title: 'Uppenbarhetsrekvisitet slopas i lagprövningen',
    status: 'MODIFIED',
    statute: 'SFS 2010:1408 (RF 11:14 & RF 12:10)',
    summary:
      'Kravet på att grundlagsstridigheten skulle vara "uppenbar" för att åsidosätta lag/förordning togs bort ur regeringsformen.',
    impactOnFlow: 'Skärper LAW-REVIEW-porten: både domstolar (RF 11:14) och myndigheter (RF 12:10) ska pröva mot grundlag direkt.',
  },
  {
    id: 'ms-1991',
    year: '1991',
    title: 'Yttrandefrihetsgrundlagen (YGL) införs',
    status: 'ADDED',
    statute: 'SFS 1991:1469 (i kraft 1992)',
    summary:
      'Utsträcker TF:s principer (censurförbud, ensamansvar, meddelarfrihet, exklusivitet) till radio, TV, film och senare databaser via YGL 1:4.',
    impactOnFlow: 'Skapar en medieskiftsport: tryck går via TF, etermedier/skyddade databaser via YGL, övrigt digitalt hamnar utanför grundlagens specialordning.',
  },
  {
    id: 'ms-1974',
    year: '1974',
    title: '1974 års regeringsform (RF)',
    status: 'MODIFIED',
    statute: 'SFS 1974:152',
    summary:
      'Kodifierar parlamentarism, folksuveränitet (RF 1:1), fri- och rättighetskatalogen (RF 2 kap.) och moderniserar KU/JO i kontrollmakten (RF 13 kap.).',
    impactOnFlow: 'Fastställer dagens överordnade normhierarki och tydliggör kompetensgränsen mellan regering, riksdag, domstolar och förvaltning.',
  },
  {
    id: 'ms-1949',
    year: '1949',
    title: '1949 års tryckfrihetsförordning (TF)',
    status: 'MODIFIED',
    statute: 'SFS 1949:105',
    summary:
      'Bygger ut meddelarfriheten, anonymitetsskyddet och efterforskningsförbudet till ett sammanhållet grundlagsskydd och renodlar 2 kap. om allmänna handlingar.',
    impactOnFlow: 'Etablerar IDENTITY-FIREWALL (TF 2:18 & 3 kap.) och ACQUIRE/TX (TF 1:7) i modern form.',
  },
  {
    id: 'ms-1815',
    year: '1815',
    title: 'Jurysystemet införs i tryckfrihetsmål',
    status: 'ADDED',
    statute: 'Ändring i 1812 års TF (idag TF 12 kap.)',
    summary:
      'Inför niomannajury i tryckfrihetsmål där friande juryutslag är slutligt bindande för domstolen.',
    impactOnFlow: 'Förstärker rättssäkerhetsbarriären i Loop E/F vid åtal om tryckfrihetsbrott.',
  },
  {
    id: 'ms-1809',
    year: '1809–1812',
    title: 'RF 1809 upphäver RF 1772; KU, JO och ny TF återinförs',
    status: 'ADDED',
    statute: 'RF 1809 · TF 1810 · TF 1812',
    summary:
      'RF 1809 upphäver uttryckligen RF 1772 och 1789 års Förenings- och säkerhetsakt, skapar Konstitutionsutskottet (KU) och Justitieombudsmannen (JO) samt återställer grundlagsskyddad tryckfrihet och offentlighetsprincip i TF 1810/1812.',
    impactOnFlow: 'Grundlägger KU/JO-delningen i Loop E och reparerar det konstitutionella avbrottet från 1772.',
  },
  {
    id: 'ms-1774',
    year: '1774',
    title: '1774 års tryckfrihetsförordning (utan grundlagsstatus)',
    status: 'MODIFIED',
    statute: 'Kongl. förordning 26 april 1774',
    summary:
      'Gustav III utfärdar en ny tryckfrihetsförordning som vanlig kunglig förordning — inte grundlag — och med snävare gränser som senare inskränktes ytterligare (1780, 1785, 1792).',
    impactOnFlow: 'Visar varför grundlagsskydd (Nivå 1–2) krävs: utan grundlagsstatus kunde flödet strypas administrativt.',
  },
  {
    id: 'ms-1772',
    year: '1772',
    title: '1772 års regeringsform (§ 39) bryter grundlagsstatusen',
    status: 'REPEALED',
    statute: 'RF 21 augusti 1772 § 39 (upphävd 1809)',
    summary:
      'Genom § 39 upphävdes alla som grundlag ansedda stadgar tillkomna efter 1680. Därmed föll TF 1766:s ställning som grundlag.',
    impactOnFlow: 'Konstitutionellt avbrott (REPEALED): förklarar historiskt varför 1766 års principer behövde återförankras 1809–1812.',
  },
  {
    id: 'ms-1766',
    year: '1766',
    title: '1766 års tryckfrihetsförordning (TF 1766) — Rotnod',
    status: 'INHERITED',
    statute: 'Kongl. förordning 2 december 1766',
    summary:
      'Avskaffar förhandscensur (utom för teologiska skrifter), inför allmänhetens rätt att ta del av och trycka offentliga handlingar (§§ 6–11) samt etablerar efterhandsansvar och grundlagsstatus.',
    impactOnFlow: 'Ursprunglig rotnod för PURPOSE (TF 1:1), PRE-BLOCK (TF 1:8), OBSERVE (TF 2:1) och EXCEPTION (TF 2:2).',
  },
];

export const ROOT_TRACE_PORTS: RootTracePort[] = [
  {
    id: 'rt-purpose',
    port: 'PURPOSE · TF 1:1',
    modernRef: 'TF 1:1 & YGL 1:1',
    origin1766: 'TF 1766 ingress & § 1 (fri skrift- och tryckfrihet, efterhandsansvar)',
    break1772: 'Grundlagsstatus upphävd genom RF 1772 § 39',
    restoration1809Plus: 'Återställd i TF 1810/1812, fördjupad i TF 1949 och speglad i YGL 1991',
    status: 'INHERITED',
    note: 'Kärnprincipen om fritt meningsutbyte och efterhandsprövning går direkt tillbaka till 1766.',
  },
  {
    id: 'rt-preblock',
    port: 'PRE-BLOCK · TF 1:8 / YGL 1:11',
    modernRef: 'TF 1:8 & YGL 1:11',
    origin1766: 'TF 1766 § 1 (avskaffade världslig censur, behöll teologisk granskning)',
    break1772: 'Censurförbudet urholkades efter RF 1772 och 1774/1780-talets ändringar',
    restoration1809Plus: 'Teologicensur avskaffad i TF 1810/1812; YGL 1:11 har snävt undantag för offentlig film för under 15 år',
    status: 'MODIFIED',
    note: 'Bredare censurförbud än 1766 men med uttryckligt avgränsat åldersundantag i YGL 1:11.',
  },
  {
    id: 'rt-observe',
    port: 'OBSERVE · TF 2:1',
    modernRef: 'TF 2:1 (allmänna handlingar)',
    origin1766: 'TF 1766 §§ 6–11 (fri tillgång till protokoll, domar och myndighetshandlingar)',
    break1772: 'Förlorade grundlagsskyddet genom RF 1772 § 39',
    restoration1809Plus: 'Återinförd i TF 1810/1812; detaljreglerad i TF 1949 och digitalt anpassad i TF 2:6–7',
    status: 'INHERITED',
    note: 'Handlingsoffentligheten är ett direkt arv från 1766, kompletterat för elektroniska upptagningar.',
  },
  {
    id: 'rt-exception',
    port: 'EXCEPTION · TF 2:2 / OSL',
    modernRef: 'TF 2:2 + OSL (SFS 2009:400)',
    origin1766: 'TF 1766 §§ 6–11 (vissa begränsade undantag bl.a. utrikes/hemliga mål)',
    break1772: 'Utvidgad kunglig sekretessstyrning efter 1772/1774',
    restoration1809Plus: 'Sekretesslagen 1937/1980 → OSL 2009; grundlagsram med sju slutna intressekategorier i TF 2:2',
    status: 'MODIFIED',
    note: 'Sekretess kräver idag både stöd i de sju kategorierna i TF 2:2 och exakt lagrum i OSL.',
  },
  {
    id: 'rt-acquire',
    port: 'ACQUIRE/TX & IDENTITY · TF 1:7, 2:18, 3 kap.',
    modernRef: 'TF 1:7, TF 2:18, TF 3:1–5',
    origin1766: 'Ej kodifierad meddelarfrihet eller efterforskningsförbud i TF 1766',
    break1772: 'Ej aktuellt 1772',
    restoration1809Plus: 'Byggdes ut som uttryckligt grundlagsskydd i TF 1949 (anonymitet, efterforskningsförbud, repressalieförbud)',
    status: 'ADDED',
    note: 'Tillagd grundlagsmekanism efter 1766 som idag utgör en bärande säkerhetsventil i flödet.',
  },
  {
    id: 'rt-kujo',
    port: 'KU / JO-SPLIT · RF 13:1–3 & RF 13:6',
    modernRef: 'RF 13:1–3 (KU), RF 13:6 & SFS 2023:499 (JO)',
    origin1766: 'Fanns inte i TF 1766 (dåvarande ständerkontroll/JK hade annan struktur)',
    break1772: 'RF 1772 koncentrerade exekutiv makt till kungen utan KU/JO',
    restoration1809Plus: 'Infördes i RF 1809 som parlamentarisk motvikt när RF 1772 upphävdes; vidareförda i RF 1974',
    status: 'ADDED',
    note: 'Kompetensdelningen KU (regering/statsråd) vs JO (myndigheter/domstolar) stammar från 1809.',
  },
  {
    id: 'rt-jury',
    port: 'JURY · TF 12:1–2',
    modernRef: 'TF 12:1–2 & YGL 10:1',
    origin1766: 'Fanns inte i TF 1766',
    break1772: 'Fanns inte 1772',
    restoration1809Plus: 'Infördes 1815 som komplement till TF 1812 för att skydda pressen mot statsmaktens påtryckningar',
    status: 'ADDED',
    note: 'Fällande dom i tryckfrihetsmål kräver först fällande utslag av minst 6 av 9 jurymedlemmar.',
  },
  {
    id: 'rt-lawreview',
    port: 'LAW-REVIEW · RF 11:14 & 12:10',
    modernRef: 'RF 11:14 (domstol) & RF 12:10 (övriga organ)',
    origin1766: 'Ingen formaliserad lagprövningsparagraf i TF 1766',
    break1772: 'RF 1772 saknade oberoende normprövning mot kungen',
    restoration1809Plus: 'Grundlagsfäst 1979/1980; uppenbarhetsrekvisitet avskaffat 2011 (SFS 2010:1408)',
    status: 'MODIFIED',
    note: 'Säkerställer i praktiken att grundlag alltid väger tyngre än vanlig lag och myndighetsföreskrift.',
  },
  {
    id: 'rt-rf1772',
    port: 'RF 1772 § 39 · HISTORISKT AVBROTT',
    modernRef: 'Upphävd norm (ej gällande rätt)',
    origin1766: 'TF 1766 stod som gällande grundlag 1766–1772',
    break1772: 'RF 1772 § 39 upphävde grundlagar stiftade efter 1680 inkl. TF 1766',
    restoration1809Plus: 'RF 1772 upphävdes formligen genom RF 1809',
    status: 'REPEALED',
    note: 'Spårningspunkt som förklarar kontinuitetsbrottet 1772–1809 i svensk konstitutionell historia.',
  },
];

// ----------------------------------------------------------------------------
// 3. TF kap. 1–14 & YGL kap. 1–11 Funktionskarta + Paragrafportar
// ----------------------------------------------------------------------------

export const TF_CHAPTER_NODES: ChapterMapNode[] = [
  {
    statute: 'TF',
    chapter: 1,
    title: 'Om tryckfrihet',
    primaryTag: 'SOURCE',
    secondaryTags: ['INPUT', 'BOUNDARY'],
    keyRefs: 'TF 1:1–12',
    flowRole: 'Ändamål (1:1), tryckt skrift (1:2), meddelarfrihet (1:7), censurförbud (1:8), exklusivitet (1:9), instruktion (1:10).',
    rootStatus: 'INHERITED',
  },
  {
    statute: 'TF',
    chapter: 2,
    title: 'Om allmänna handlingars offentlighet',
    primaryTag: 'ACCESS',
    secondaryTags: ['EXCEPTION', 'IDENTITY', 'REVIEW'],
    keyRefs: 'TF 2:1–20',
    flowRole: 'Handlingsoffentlighet (2:1), sekretessport (2:2), handlingsbegrepp (2:3–14), utlämnande (2:15–17), efterforskningsförbud (2:18), överklagande (2:19).',
    rootStatus: 'INHERITED',
  },
  {
    statute: 'TF',
    chapter: 3,
    title: 'Om rätt till anonymitet',
    primaryTag: 'IDENTITY',
    secondaryTags: ['BOUNDARY', 'SANCTION'],
    keyRefs: 'TF 3:1–7',
    flowRole: 'Källskydd, tystnadsplikt för redaktion, efterforskningsförbud (3:5) och repressalieförbud (3:6).',
    rootStatus: 'ADDED',
  },
  {
    statute: 'TF',
    chapter: 4,
    title: 'Om framställning av tryckta skrifter',
    primaryTag: 'INPUT',
    secondaryTags: ['BOUNDARY'],
    keyRefs: 'TF 4:1–7',
    flowRole: 'Rätt att framställa skrifter utan hinder, ursprungsuppgifter och pliktexemplar.',
    rootStatus: 'MODIFIED',
  },
  {
    statute: 'TF',
    chapter: 5,
    title: 'Om utgivning av periodiska skrifter',
    primaryTag: 'RESPONSIBILITY',
    secondaryTags: ['INPUT'],
    keyRefs: 'TF 5:1–14',
    flowRole: 'Utgivningsbevis och krav på utsedd ansvarig utgivare för tidningar och tidskrifter.',
    rootStatus: 'MODIFIED',
  },
  {
    statute: 'TF',
    chapter: 6,
    title: 'Om spridning av tryckta skrifter',
    primaryTag: 'ACCESS',
    secondaryTags: ['BOUNDARY'],
    keyRefs: 'TF 6:1–4',
    flowRole: 'Fri spridningsrätt och snäva undantag mot spridningshinder.',
    rootStatus: 'INHERITED',
  },
  {
    statute: 'TF',
    chapter: 7,
    title: 'Om tryckfrihetsbrott',
    primaryTag: 'EXCEPTION',
    secondaryTags: ['SANCTION'],
    keyRefs: 'TF 7:1–23',
    flowRole: 'Uttömmande brottskatalog med krav på dubbel straffbarhet samt begränsningar vid kvalificerad sekretess (7:21–22).',
    rootStatus: 'MODIFIED',
  },
  {
    statute: 'TF',
    chapter: 8,
    title: 'Ansvarighetsregler',
    primaryTag: 'RESPONSIBILITY',
    secondaryTags: ['BOUNDARY'],
    keyRefs: 'TF 8:1–12',
    flowRole: 'Ensamansvar och successiv ansvarskedja (utgivare → ägare → tryckare → spridare; författare för icke-periodisk skrift).',
    rootStatus: 'MODIFIED',
  },
  {
    statute: 'TF',
    chapter: 9,
    title: 'Om tillsyn och åtal',
    primaryTag: 'REVIEW',
    secondaryTags: ['SANCTION'],
    keyRefs: 'TF 9:1–7',
    flowRole: 'JK övervakar TF-gränserna och är ensam allmän åklagare (9:1–2), preskriptionsfrister (9:3) och enskilt åtal vid förtal (9:6).',
    rootStatus: 'MODIFIED',
  },
  {
    statute: 'TF',
    chapter: 10,
    title: 'Om särskilda tvångsmedel',
    primaryTag: 'SANCTION',
    secondaryTags: ['BOUNDARY'],
    keyRefs: 'TF 10:1–14',
    flowRole: 'Konfiskering och beslag av tryckt skrift endast under strikta grundlagsvillkor.',
    rootStatus: 'MODIFIED',
  },
  {
    statute: 'TF',
    chapter: 11,
    title: 'Om enskilt anspråk',
    primaryTag: 'SANCTION',
    secondaryTags: ['RESPONSIBILITY'],
    keyRefs: 'TF 11:1–5',
    flowRole: 'Skadestånd vid tryckfrihetsbrott följer grundlagens ansvarskedja.',
    rootStatus: 'MODIFIED',
  },
  {
    statute: 'TF',
    chapter: 12,
    title: 'Om rättegången i tryckfrihetsmål',
    primaryTag: 'REVIEW',
    secondaryTags: ['FEEDBACK'],
    keyRefs: 'TF 12:1–16',
    flowRole: 'Särskild forumregel och niomannajury (12:1–2) med slutligt bindande friande utslag.',
    rootStatus: 'ADDED',
  },
  {
    statute: 'TF',
    chapter: 13,
    title: 'Om skrifter tryckta utomlands',
    primaryTag: 'BOUNDARY',
    secondaryTags: ['RESPONSIBILITY'],
    keyRefs: 'TF 13:1–6',
    flowRole: 'Avgränsar när utomlands tryckta skrifter som sprids i Sverige omfattas av TF.',
    rootStatus: 'MODIFIED',
  },
  {
    statute: 'TF',
    chapter: 14,
    title: 'Allmänna bestämmelser',
    primaryTag: 'FEEDBACK',
    secondaryTags: ['REVIEW'],
    keyRefs: 'TF 14:1–5',
    flowRole: 'Resning, skyndsam handläggning och tillämpning av rättegångsbalken när TF inte säger annat.',
    rootStatus: 'MODIFIED',
  },
];

export const YGL_CHAPTER_NODES: ChapterMapNode[] = [
  {
    statute: 'YGL',
    chapter: 1,
    title: 'Inledande bestämmelser och tillämpningsområde',
    primaryTag: 'SOURCE',
    secondaryTags: ['BOUNDARY', 'INPUT'],
    keyRefs: 'YGL 1:1–15',
    flowRole: 'Ändamål (1:1), databasregeln (1:4), meddelarfrihet (1:10), censurförbud inkl. 15-årsundantag film (1:11), exklusivitet (1:14).',
    rootStatus: 'ADDED',
  },
  {
    statute: 'YGL',
    chapter: 2,
    title: 'Om rätt till anonymitet',
    primaryTag: 'IDENTITY',
    secondaryTags: ['BOUNDARY'],
    keyRefs: 'YGL 2:1–7',
    flowRole: 'Spegling av TF 3 kap.: källskydd, tystnadsplikt, efterforsknings- och repressalieförbud.',
    rootStatus: 'ADDED',
  },
  {
    statute: 'YGL',
    chapter: 3,
    title: 'Om sändning, framställning och spridning',
    primaryTag: 'ACCESS',
    secondaryTags: ['INPUT', 'BOUNDARY'],
    keyRefs: 'YGL 3:1–12',
    flowRole: 'Etableringsfrihet för tråd, tillståndsvillkor för etern samt fri spridning av tekniska upptagningar.',
    rootStatus: 'ADDED',
  },
  {
    statute: 'YGL',
    chapter: 4,
    title: 'Om utgivare',
    primaryTag: 'RESPONSIBILITY',
    secondaryTags: ['INPUT'],
    keyRefs: 'YGL 4:1–6',
    flowRole: 'Krav på ansvarig utgivare för program, databaser och tekniska upptagningar.',
    rootStatus: 'ADDED',
  },
  {
    statute: 'YGL',
    chapter: 5,
    title: 'Om yttrandefrihetsbrott',
    primaryTag: 'EXCEPTION',
    secondaryTags: ['SANCTION'],
    keyRefs: 'YGL 5:1–6',
    flowRole: 'Hänvisar till brottskatalogen i TF 7 kap. plus olaga våldsskildring; reglerar preskription och kvalificerad sekretess.',
    rootStatus: 'ADDED',
  },
  {
    statute: 'YGL',
    chapter: 6,
    title: 'Ansvarighetsregler',
    primaryTag: 'RESPONSIBILITY',
    secondaryTags: ['BOUNDARY'],
    keyRefs: 'YGL 6:1–7',
    flowRole: 'Ensamansvar för utgivaren och subsidiär ansvarskedja i YGL-medier.',
    rootStatus: 'ADDED',
  },
  {
    statute: 'YGL',
    chapter: 7,
    title: 'Om tillsyn och åtal',
    primaryTag: 'REVIEW',
    secondaryTags: ['SANCTION'],
    keyRefs: 'YGL 7:1–7',
    flowRole: 'JK som ensam allmän åklagare (och övervakare) även för yttrandefrihetsbrott.',
    rootStatus: 'ADDED',
  },
  {
    statute: 'YGL',
    chapter: 8,
    title: 'Om skadestånd',
    primaryTag: 'SANCTION',
    secondaryTags: ['RESPONSIBILITY'],
    keyRefs: 'YGL 8:1–4',
    flowRole: 'Enskilt anspråk följer samma ensamansvarsprincip som i TF 11 kap.',
    rootStatus: 'ADDED',
  },
  {
    statute: 'YGL',
    chapter: 9,
    title: 'Om rättegången i yttrandefrihetsmål',
    primaryTag: 'REVIEW',
    secondaryTags: ['FEEDBACK'],
    keyRefs: 'YGL 9:1',
    flowRole: 'Hänvisar till rättegångsordningen och jurysystemet i TF 12 kap.',
    rootStatus: 'ADDED',
  },
  {
    statute: 'YGL',
    chapter: 10,
    title: 'Om program och tekniska upptagningar från utlandet',
    primaryTag: 'BOUNDARY',
    secondaryTags: ['RESPONSIBILITY'],
    keyRefs: 'YGL 10:1–2',
    flowRole: 'Avgränsar tillämpligheten för utländska sändningar och upptagningar.',
    rootStatus: 'ADDED',
  },
  {
    statute: 'YGL',
    chapter: 11,
    title: 'Allmänna bestämmelser',
    primaryTag: 'FEEDBACK',
    secondaryTags: ['REVIEW'],
    keyRefs: 'YGL 11:1',
    flowRole: 'Skyndsamhetskrav och hänvisning till TF 14 kap. i tillämpliga delar.',
    rootStatus: 'ADDED',
  },
];

export const PARAGRAPH_PORTS: ParagraphPortNode[] = [
  { id: 'p-purpose', port: 'PURPOSE', statute: 'TF', ref: 'TF 1:1', tag: 'SOURCE', loop: 'Loop B', summary: 'Fritt meningsutbyte, allsidig upplysning, publiceringsfrihet och efterhandsansvar.', rootStatus: 'INHERITED' },
  { id: 'p-acquire', port: 'ACQUIRE/TX', statute: 'TF', ref: 'TF 1:7', tag: 'INPUT', loop: 'Loop C', summary: 'Meddelar- och anskaffarfrihet för offentliggörande i tryckt skrift.', rootStatus: 'ADDED' },
  { id: 'p-preblock', port: 'PRE-BLOCK', statute: 'TF', ref: 'TF 1:8', tag: 'BOUNDARY', loop: 'Loop C', summary: 'Förbud mot offentlig förhandsgranskning och hindrande åtgärder.', rootStatus: 'MODIFIED' },
  { id: 'p-exclusive', port: 'EXCLUSIVE', statute: 'TF', ref: 'TF 1:9', tag: 'BOUNDARY', loop: 'Loop C', summary: 'Exklusivitetsprincipen: ingripanden och ansvar kräver uttryckligt stöd i TF.', rootStatus: 'MODIFIED' },
  { id: 'p-interpret', port: 'INTERPRET', statute: 'TF', ref: 'TF 1:10', tag: 'BOUNDARY', loop: 'Loop C', summary: 'Instruktion: hellre fria än fälla, se mer till syfte än framställningssätt.', rootStatus: 'MODIFIED' },
  { id: 'p-observe', port: 'OBSERVE', statute: 'TF', ref: 'TF 2:1', tag: 'ACCESS', loop: 'Loop D', summary: 'Var och en har rätt att ta del av allmänna handlingar.', rootStatus: 'INHERITED' },
  { id: 'p-exception', port: 'EXCEPTION', statute: 'TF', ref: 'TF 2:2', tag: 'EXCEPTION', loop: 'Loop D', summary: 'Sekretess får bara byggas inom 7 angivna intressekategorier och med stöd i OSL.', rootStatus: 'MODIFIED' },
  { id: 'p-type', port: 'TYPE', statute: 'TF', ref: 'TF 2:3', tag: 'INPUT', loop: 'Loop D', summary: 'Definierar handlingsbegreppet (framställning i skrift/bild och upptagning).', rootStatus: 'MODIFIED' },
  { id: 'p-public', port: 'PUBLIC?', statute: 'TF', ref: 'TF 2:4', tag: 'ACCESS', loop: 'Loop D', summary: 'Allmän = förvarad hos myndighet samt inkommen eller upprättad.', rootStatus: 'INHERITED' },
  { id: 'p-stored', port: 'STORED', statute: 'TF', ref: 'TF 2:6–7', tag: 'INPUT', loop: 'Loop D', summary: 'Avgör när digitala upptagningar och sammanställningar anses förvarade.', rootStatus: 'ADDED' },
  { id: 'p-input', port: 'INPUT', statute: 'TF', ref: 'TF 2:9', tag: 'INPUT', loop: 'Loop D', summary: 'När en handling anses inkommen till myndighet.', rootStatus: 'MODIFIED' },
  { id: 'p-commit', port: 'COMMIT', statute: 'TF', ref: 'TF 2:10', tag: 'INPUT', loop: 'Loop D', summary: 'När en handling anses upprättad (expedierad eller slutbehandlad).', rootStatus: 'MODIFIED' },
  { id: 'p-exclude', port: 'EXCLUDE', statute: 'TF', ref: 'TF 2:12–14', tag: 'EXCEPTION', loop: 'Loop D', summary: 'Undantar minnesanteckningar, utkast och mellanprodukter som inte arkiverats.', rootStatus: 'MODIFIED' },
  { id: 'p-read', port: 'READ / COPY', statute: 'TF', ref: 'TF 2:15–16', tag: 'ACCESS', loop: 'Loop D', summary: 'Tillhandahållande på stället genast eller så snart möjligt; kopia skyndsamt.', rootStatus: 'INHERITED' },
  { id: 'p-route', port: 'ROUTE', statute: 'TF', ref: 'TF 2:17', tag: 'ACCESS', loop: 'Loop D', summary: 'Begäran prövas i första hand av den myndighet som förvarar handlingen.', rootStatus: 'MODIFIED' },
  { id: 'p-idfw', port: 'IDENTITY-FIREWALL', statute: 'TF', ref: 'TF 2:18 & 3:5', tag: 'IDENTITY', loop: 'Loop C', summary: 'Begränsar efterforskning av sökandens identitet/syfte samt förbud mot källefterforskning.', rootStatus: 'ADDED' },
  { id: 'p-appeal', port: 'APPEAL', statute: 'TF', ref: 'TF 2:19 & OSL 6:3', tag: 'REVIEW', loop: 'Loop E', summary: 'Överklagande till domstol efter myndighetsbeslut (OSL 6:3); undantag för riksdag/regering.', rootStatus: 'MODIFIED' },
  { id: 'p-lawcourt', port: 'LAW-REVIEW (DOMSTOL)', statute: 'RF', ref: 'RF 11:14', tag: 'REVIEW', loop: 'Loop E', summary: 'Domstol får inte tillämpa föreskrift som strider mot grundlag eller överordnad författning.', rootStatus: 'MODIFIED' },
  { id: 'p-lawadmin', port: 'LAW-REVIEW (ORGAN)', statute: 'RF', ref: 'RF 12:10', tag: 'REVIEW', loop: 'Loop E', summary: 'Annat offentligt organ får inte tillämpa föreskrift som strider mot grundlag.', rootStatus: 'MODIFIED' },
  { id: 'p-ku', port: 'KU-GRANSKNING', statute: 'RF', ref: 'RF 13:1–3', tag: 'REVIEW', loop: 'Loop E', summary: 'KU granskar statsrådens tjänsteutövning och regeringsärenden; åtal prövas av HD.', rootStatus: 'ADDED' },
  { id: 'p-jo', port: 'JO-TILLSYN', statute: 'RF', ref: 'RF 13:6', tag: 'REVIEW', loop: 'Loop E', summary: 'Parlamentarisk tillsyn över myndigheter/domstolar; regering/statsråd uttryckligen undantagna.', rootStatus: 'ADDED' },
  { id: 'p-jk', port: 'JK-TF', statute: 'TF', ref: 'TF 9:1–3 & 3:7', tag: 'SANCTION', loop: 'Loop E', summary: 'JK övervakar TF/YGL, är ensam allmän åklagare för TF-brott och beivrar efterforskningsbrott.', rootStatus: 'MODIFIED' },
  { id: 'p-jury', port: 'JURY-BARRIÄR', statute: 'TF', ref: 'TF 12:1–2', tag: 'FEEDBACK', loop: 'Loop F', summary: 'Niomannajury prövar brottslighet; friande juryutslag kan inte ändras av domstolen.', rootStatus: 'ADDED' },
  { id: 'p-ygldb', port: 'YGL-DATABASPORT', statute: 'YGL', ref: 'YGL 1:4', tag: 'BOUNDARY', loop: 'Loop C', summary: 'Avgör om digital databas/webbplats har grundlagsskydd (automatiskt eller via utgivningsbevis).', rootStatus: 'ADDED' },
  { id: 'p-yglcensor', port: 'YGL-CENSURPORT', statute: 'YGL', ref: 'YGL 1:11', tag: 'BOUNDARY', loop: 'Loop C', summary: 'Censurförbud för YGL-medier med snävt undantag för offentlig filmvisning för under 15 år.', rootStatus: 'ADDED' },
];

// ----------------------------------------------------------------------------
// 4. Loop D — Dokumentklassificering (TF 2:3–14) & OSL-sekretessport (TF 2:2)
// ----------------------------------------------------------------------------

export type TriState = 'yes' | 'no' | 'unknown';

export interface DocumentClassificationInput {
  isDocumentTf23: TriState;
  heldByAuthorityOrEquivalent: TriState;
  isMunicipalCompanyOrAnnex: boolean;
  receivedOrDrawnUp: 'received' | 'drawn_up' | 'neither' | 'unknown';
  isExcludedDraftOrMemo: TriState;
  archivedForFutureUse: TriState;
}

export interface DocumentClassificationResult {
  status: 'PUBLIC' | 'NOT_PUBLIC' | 'UNKNOWN';
  legalBasis: string[];
  reasoning: string;
  steps: Array<{ port: string; ref: string; outcome: string }>;
}

export function classifyPublicDocument(
  input: DocumentClassificationInput
): DocumentClassificationResult {
  const steps: Array<{ port: string; ref: string; outcome: string }> = [];
  const legalBasis: string[] = [];

  if (input.isDocumentTf23 === 'unknown') {
    steps.push({ port: 'TYPE', ref: 'TF 2:3', outcome: 'UNKNOWN — oklart om objektet är en handling' });
    return {
      status: 'UNKNOWN',
      legalBasis: ['TF 2:3'],
      reasoning: 'Indata saknas om huruvida objektet utgör en handling i skrift, bild eller teknisk upptagning.',
      steps,
    };
  }
  if (input.isDocumentTf23 === 'no') {
    steps.push({ port: 'TYPE', ref: 'TF 2:3', outcome: 'EJ HANDLING' });
    return {
      status: 'NOT_PUBLIC',
      legalBasis: ['TF 2:3'],
      reasoning: 'Objektet uppfyller inte handlingsbegreppet i TF 2:3 och kan därför inte vara allmän handling.',
      steps,
    };
  }
  steps.push({ port: 'TYPE', ref: 'TF 2:3', outcome: 'HANDLING BEKRÄFTAD' });
  legalBasis.push('TF 2:3');

  if (input.heldByAuthorityOrEquivalent === 'unknown') {
    steps.push({ port: 'STORED', ref: 'TF 2:4, 2:6–7', outcome: 'UNKNOWN — förvaringsstatus okänd' });
    return {
      status: 'UNKNOWN',
      legalBasis: [...legalBasis, 'TF 2:4'],
      reasoning: 'Kan inte avgöra om handlingen är förvarad hos myndighet eller jämställt organ (OSL 2:3–4).',
      steps,
    };
  }
  if (input.heldByAuthorityOrEquivalent === 'no') {
    steps.push({ port: 'STORED', ref: 'TF 2:4, OSL 2:3–4', outcome: 'EJ FÖRVARAD HOS MYNDIGHET' });
    return {
      status: 'NOT_PUBLIC',
      legalBasis: [...legalBasis, 'TF 2:4'],
      reasoning: 'Handlingen förvaras inte hos myndighet eller ett med myndighet jämställt organ.',
      steps,
    };
  }
  const holderRef = input.isMunicipalCompanyOrAnnex ? 'TF 2:4 + OSL 2:3–4' : 'TF 2:4, 2:6–7';
  steps.push({ port: 'STORED', ref: holderRef, outcome: 'FÖRVARAD' });
  legalBasis.push(holderRef);

  if (input.receivedOrDrawnUp === 'unknown') {
    steps.push({ port: 'INPUT/COMMIT', ref: 'TF 2:9–10', outcome: 'UNKNOWN — okänt om inkommen/upprättad' });
    return {
      status: 'UNKNOWN',
      legalBasis: [...legalBasis, 'TF 2:9–10'],
      reasoning: 'Det saknas uppgift om handlingen är inkommen (TF 2:9) eller upprättad (TF 2:10).',
      steps,
    };
  }
  if (input.receivedOrDrawnUp === 'neither') {
    steps.push({ port: 'INPUT/COMMIT', ref: 'TF 2:9–10', outcome: 'VARKEN INKOMMEN ELLER UPPRÄTTAD' });
    return {
      status: 'NOT_PUBLIC',
      legalBasis: [...legalBasis, 'TF 2:9–10'],
      reasoning: 'Handlingen är pågående arbetsmaterial och varken inkommen eller upprättad enligt TF 2:9–10.',
      steps,
    };
  }
  const originRef = input.receivedOrDrawnUp === 'received' ? 'TF 2:9 (inkommen)' : 'TF 2:10 (upprättad)';
  steps.push({ port: 'INPUT/COMMIT', ref: originRef, outcome: 'UPPFYLLD' });
  legalBasis.push(originRef);

  if (input.isExcludedDraftOrMemo === 'unknown') {
    steps.push({ port: 'EXCLUDE', ref: 'TF 2:12–14', outcome: 'UNKNOWN — oklart om minnesanteckning/utkast' });
    return {
      status: 'UNKNOWN',
      legalBasis: [...legalBasis, 'TF 2:12–14'],
      reasoning: 'Oklart om handlingen faller under undantagen för minnesanteckningar/utkast i TF 2:12–14.',
      steps,
    };
  }
  if (input.isExcludedDraftOrMemo === 'yes') {
    if (input.archivedForFutureUse === 'unknown') {
      steps.push({ port: 'EXCLUDE', ref: 'TF 2:12', outcome: 'UNKNOWN — arkiveringsstatus okänd' });
      return {
        status: 'UNKNOWN',
        legalBasis: [...legalBasis, 'TF 2:12'],
        reasoning: 'Minnesanteckning/utkast kan bli allmän om den tas om hand för arkivering — uppgift saknas.',
        steps,
      };
    }
    if (input.archivedForFutureUse === 'no') {
      steps.push({ port: 'EXCLUDE', ref: 'TF 2:12–14', outcome: 'UNDANTAGEN (EJ ARKIVERAD)' });
      return {
        status: 'NOT_PUBLIC',
        legalBasis: [...legalBasis, 'TF 2:12–14'],
        reasoning: 'Utkast/minnesanteckning som inte har expedierats eller tagits om hand för arkivering är inte allmän handling.',
        steps,
      };
    }
    steps.push({ port: 'EXCLUDE', ref: 'TF 2:12', outcome: 'ARKIVERAD → ÖVERGÅR TILL ALLMÄN' });
    legalBasis.push('TF 2:12');
  } else {
    steps.push({ port: 'EXCLUDE', ref: 'TF 2:12–14', outcome: 'INGET UNDANTAG' });
  }

  legalBasis.push('TF 2:1');
  return {
    status: 'PUBLIC',
    legalBasis,
    reasoning: 'Handlingen är allmän enligt TF 2:1 och 2:3–14 och ska nu prövas mot TF 2:2 och OSL (sekretessporten).',
    steps,
  };
}

export type SecrecyRequirementType = 'none' | 'straight' | 'reversed' | 'absolute' | 'unknown';

export interface OslGateInput {
  documentStatus: 'PUBLIC' | 'NOT_PUBLIC' | 'UNKNOWN';
  hasTf22CategoryAndOslProvision: TriState;
  secrecyType: SecrecyRequirementType;
  harmExpected: TriState;
  secrecyBreakerApplies: boolean;
  maskingPossible: boolean;
  reservationResolvesHarm: boolean;
}

export interface OslGateResult {
  decision:
    | 'RELEASE'
    | 'PARTIAL_WITH_MASKING'
    | 'RELEASE_WITH_RESERVATION'
    | 'REFUSE_SECRECY'
    | 'NOT_APPLICABLE'
    | 'UNKNOWN';
  legalBasis: string[];
  summary: string;
  nextAction: string;
}

export function evaluateOslGate(input: OslGateInput): OslGateResult {
  if (input.documentStatus === 'NOT_PUBLIC') {
    return {
      decision: 'NOT_APPLICABLE',
      legalBasis: ['TF 2:1', 'TF 2:4'],
      summary: 'Ingen allmän handling enligt Loop D — offentlighetsprincipens utlämnandeplikt utlöses inte.',
      nextAction: 'Pröva ev. service-/partsinsyn separat, eller begär skriftligt besked om myndigheten nekar handlingens allmänna status (OSL 6:3).',
    };
  }
  if (input.documentStatus === 'UNKNOWN') {
    return {
      decision: 'UNKNOWN',
      legalBasis: ['TF 2:3–14'],
      summary: 'Handlingsstatus är UNKNOWN — sekretessporten kan inte avgöra utlämnande utan att gissa.',
      nextAction: 'Komplettera handlingsklassificeringen i Loop D först.',
    };
  }

  if (input.hasTf22CategoryAndOslProvision === 'unknown') {
    return {
      decision: 'UNKNOWN',
      legalBasis: ['TF 2:2', 'OSL'],
      summary: 'Oklart om någon sekretessbestämmelse i OSL med stöd i TF 2:2 är tillämplig.',
      nextAction: 'Identifiera exakt OSL-kapitel och paragraf innan sekretess åberopas.',
    };
  }

  if (input.hasTf22CategoryAndOslProvision === 'no' || input.secrecyType === 'none') {
    return {
      decision: 'RELEASE',
      legalBasis: ['TF 2:1', 'TF 2:2', 'TF 2:15–16'],
      summary: 'Ingen tillämplig sekretessbestämmelse i OSL med stöd av TF 2:2. Huvudregeln om offentlighet gäller.',
      nextAction: 'Lämna ut handlingen genast eller så snart möjligt på stället (TF 2:15) eller som kopia skyndsamt (TF 2:16).',
    };
  }

  if (input.secrecyBreakerApplies) {
    return {
      decision: 'RELEASE',
      legalBasis: ['OSL 10 kap. (t.ex. 10:1–3, 10:27)', 'TF 2:15–16'],
      summary: 'Sekretessbrytande regel (t.ex. samtycke, nödvändigt utlämnande eller partsinsyn) häver sekretessen i det aktuella fallet.',
      nextAction: 'Dokumentera den sekretessbrytande paragrafen och lämna ut handlingen.',
    };
  }

  if (input.secrecyType === 'unknown') {
    return {
      decision: 'UNKNOWN',
      legalBasis: ['TF 2:2', 'OSL'],
      summary: 'Skaderekvisit (rakt, omvänt eller absolut) saknas i indata — ingen tyst gissning tillåts.',
      nextAction: 'Ange typ av skaderekvisit enligt aktuell OSL-bestämmelse.',
    };
  }

  let secrecyTriggered = false;
  if (input.secrecyType === 'absolute') {
    secrecyTriggered = true;
  } else if (input.secrecyType === 'straight') {
    // Rakt skaderekvisit: presumtion för offentlighet; sekretess bara om skada kan antas
    if (input.harmExpected === 'unknown') {
      return {
        decision: 'UNKNOWN',
        legalBasis: ['TF 2:2', 'OSL (rakt skaderekvisit)'],
        summary: 'Rakt skaderekvisit kräver skadebedömning (presumtion för offentlighet). Skaderisk är UNKNOWN.',
        nextAction: 'Utför konkret skadeprövning; om skada inte kan antas ska handlingen lämnas ut.',
      };
    }
    secrecyTriggered = input.harmExpected === 'yes';
  } else if (input.secrecyType === 'reversed') {
    // Omvänt skaderekvisit: presumtion för sekretess om det inte står klart att uppgiften kan röjas utan skada
    if (input.harmExpected === 'unknown') {
      return {
        decision: 'UNKNOWN',
        legalBasis: ['TF 2:2', 'OSL (omvänt skaderekvisit)'],
        summary: 'Omvänt skaderekvisit kräver prövning om det står klart att röjande sker utan skada. Indata är UNKNOWN.',
        nextAction: 'Pröva om avsaknad av skada står helt klar; annars gäller sekretess.',
      };
    }
    secrecyTriggered = input.harmExpected === 'yes';
  }

  if (!secrecyTriggered) {
    return {
      decision: 'RELEASE',
      legalBasis: ['TF 2:1', 'TF 2:15–16', `OSL (${input.secrecyType === 'straight' ? 'rakt' : 'omvänt'} skaderekvisit)`],
      summary: 'Skaderekvisitet är inte uppfyllt — offentlighet råder.',
      nextAction: 'Lämna ut handlingen utan obefogat dröjsmål och utan efterforskning av syfte (TF 2:18).',
    };
  }

  if (input.reservationResolvesHarm && input.secrecyType !== 'absolute') {
    return {
      decision: 'RELEASE_WITH_RESERVATION',
      legalBasis: ['OSL 10:14', 'TF 2:15–16', 'TF 2:19'],
      summary: 'Skaderisken kan undanröjas genom förbehåll enligt OSL 10:14 i stället för totalt avslag.',
      nextAction: 'Lämna ut med skriftligt förbehåll. Sökanden har rätt att överklaga förbehållet enligt TF 2:19.',
    };
  }

  if (input.maskingPossible) {
    return {
      decision: 'PARTIAL_WITH_MASKING',
      legalBasis: ['TF 2:15', 'OSL 6:3', 'TF 2:19'],
      summary: 'Endast delar av handlingen omfattas av sekretess. Resterande delar ska lämnas ut maskerade.',
      nextAction: 'Lämna ut icke-sekretessbelagda delar skyndsamt och informera om rätt till skriftligt myndighetsbeslut (OSL 6:3) för de maskerade delarna.',
    };
  }

  return {
    decision: 'REFUSE_SECRECY',
    legalBasis: ['TF 2:2', 'OSL 6:3', 'TF 2:19'],
    summary: 'Sekretess hindrar utlämnande i sin helhet (skaderekvisit/absolut sekretess uppfyllt utan förbehålls- eller maskeringslösning).',
    nextAction: 'Informera sökanden om rätten att begära skriftligt myndighetsbeslut enligt OSL 6:3 för överklagande till kammarrätt enligt TF 2:19.',
  };
}

// ----------------------------------------------------------------------------
// 5. Loop E — R(x) Konstitutionell Kompetensrouter
// ----------------------------------------------------------------------------

export type ActorType =
  | 'authority'
  | 'court'
  | 'government_minister'
  | 'parliament'
  | 'municipal_company'
  | 'media_publisher'
  | 'private_individual';

export type ConstitutionalIssueType =
  | 'document_refusal'
  | 'pre_block_censorship'
  | 'source_investigation'
  | 'tf_ygl_offense'
  | 'norm_conflict'
  | 'administrative_error'
  | 'ministerial_conduct';

export type MediaChannelType =
  | 'print_tf'
  | 'broadcast_database_ygl'
  | 'non_covered_digital'
  | 'public_record';

export interface RouterCaseInput {
  title: string;
  actor: ActorType;
  issue: ConstitutionalIssueType;
  medium: MediaChannelType;
  hasFormalAuthorityDecision: boolean;
  isQualifiedSecrecyBreach: boolean;
  isDefamationPrivateClaim: boolean;
  euLawInvolved: boolean;
  statutoryConflictWithConstitution: boolean;
  withinPrescriptionWindow: TriState;
}

export interface RouteEntry {
  organ: 'KU' | 'JO' | 'JK' | 'DOMSTOL' | 'LAGPRÖVNING' | 'MYNDIGHET' | 'UTANFÖR_TF_YGL';
  role: string;
  statuteRefs: string[];
  action: string;
}

export interface ExcludedOrganEntry {
  organ: string;
  reason: string;
  statuteRef: string;
}

export interface RouterEvaluationResult {
  normCheck: string;
  mediaScope: string;
  primaryRoutes: RouteEntry[];
  excludedRoutes: ExcludedOrganEntry[];
  preconditions: string[];
  coverageNotes: string[];
}

export function routeConstitutionalFlow(input: RouterCaseInput): RouterEvaluationResult {
  const primaryRoutes: RouteEntry[] = [];
  const excludedRoutes: ExcludedOrganEntry[] = [];
  const preconditions: string[] = [];
  const coverageNotes: string[] = [];

  // 1. Medie- och tillämpningsområde (TF / YGL / utanför)
  let mediaScope = 'Allmänna handlingar regleras i TF 2 kap. oberoende av medium (digitalt eller papper).';
  if (input.medium === 'print_tf') {
    mediaScope = 'Tryckt skrift → omfattas av TF (exklusivitetsprincip TF 1:9, ensamansvar TF 8 kap., JK-åtal TF 9:2, jury TF 12:1).';
  } else if (input.medium === 'broadcast_database_ygl') {
    mediaScope = 'Etermedium / grundlagsskyddad databas (YGL 1:4) → omfattas av YGL (censurförbud YGL 1:11, exklusivitet YGL 1:14, JK-åtal YGL 7:1).';
  } else if (input.medium === 'non_covered_digital') {
    mediaScope = 'Digital publikation utan utgivningsbevis / utanför YGL 1:4 → TF/YGL:s specialordning gäller EJ; RF 2:1 och vanlig lag tillämpas.';
    coverageNotes.push('G01 (Medieport): Publikationen saknar skydd enligt YGL 1:4 och styrs därför bort från TF/YGL:s exklusiva spår.');
  }

  // 2. Normhierarki (Grundlag först: RF 10:6, RF 11:14, RF 12:10)
  let normCheck = 'Grundlag (RF → TF/YGL) kontrolleras först; ingen vanlig lag eller brottsbalksprövning får sätta grundlag ur spel.';
  if (input.statutoryConflictWithConstitution || input.issue === 'norm_conflict') {
    const isCourt = input.actor === 'court';
    normCheck = isCourt
      ? 'Normkonflikt identifierad hos domstol: RF 11:14 (utan uppenbarhetsrekvisit sedan 2011) kräver att grundlagsstridig föreskrift inte tillämpas.'
      : 'Normkonflikt identifierad hos offentligt organ: RF 12:10 kräver att grundlagsstridig föreskrift inte tillämpas.';
    primaryRoutes.push({
      organ: 'LAGPRÖVNING',
      role: isCourt ? 'Domstols lagprövning' : 'Offentligt organs lagprövning',
      statuteRefs: [isCourt ? 'RF 11:14' : 'RF 12:10', ...(input.euLawInvolved ? ['RF 10:6'] : [])],
      action: 'Åsidosätt lägre föreskrift som strider mot RF, TF eller YGL (och beakta RF 10:6 vid EU-rättslig normkonflikt).',
    });
  } else if (input.euLawInvolved) {
    normCheck = 'EU-rätt berörd: kontrollera gränserna för beslutanderättens överlåtelse i RF 10:6 mot TF/YGL:s grunder.';
    coverageNotes.push('RF 10:6: Svensk grundlagsprövning avgränsar EU-rättens företräde mot statsskickets grunder.');
  }

  // 3. JO-dioden: Regering/statsråd är uttryckligen undantagna från JO (SFS 2023:499)
  if (input.actor === 'government_minister') {
    excludedRoutes.push({
      organ: 'JO (Riksdagens ombudsmän)',
      reason: 'Regeringen och enskilda statsråd är uttryckligen undantagna från JO:s tillsyn ("routing diode").',
      statuteRef: 'RF 13:6 & SFS 2023:499',
    });
  }

  // 4. Specifika sakfrågor
  if (input.issue === 'ministerial_conduct' || input.actor === 'government_minister') {
    primaryRoutes.push({
      organ: 'KU',
      role: 'Konstitutionsutskottets granskning av regering/statsråd',
      statuteRefs: ['RF 13:1', 'RF 13:2', 'RF 13:3'],
      action: 'KU granskar statsråds tjänsteutövning och regeringsärendens handläggning och anmäler resultatet till riksdagen; vid grovt brott i tjänsten beslutar KU om åtal inför Högsta domstolen (RF 13:3).',
    });
  }

  if (input.issue === 'document_refusal') {
    if (input.actor === 'government_minister' || input.actor === 'parliament') {
      excludedRoutes.push({
        organ: 'Kammarrätt (ordinärt TF 2:19-överklagande)',
        reason: 'Beslut av regeringen eller riksdagen om avslag på begäran om allmän handling kan inte överklagas till kammarrätt enligt TF 2:19.',
        statuteRef: 'TF 2:19 (jfr G02)',
      });
      coverageNotes.push('G02 (TF 2:19-undantag): Regeringsbeslut kan inte överklagas till kammarrätt (KU-granskning enligt RF 13:1 blir i stället kontrollspår; för riksdagsförvaltningen finns särskild lagreglering).');
    } else if (input.actor === 'private_individual') {
      primaryRoutes.push({
        organ: 'UTANFÖR_TF_YGL',
        role: 'Privat subjekt omfattas ej av TF 2 kap.',
        statuteRefs: ['TF 2:1', 'TF 2:4', 'OSL 2:3–4'],
        action: 'Handlingsoffentligheten gäller myndigheter samt organ som jämställs enligt OSL 2:3–4 (t.ex. kommunala bolag), inte renodlade privatpersoner.',
      });
    } else {
      if (!input.hasFormalAuthorityDecision) {
        preconditions.push(
          'OSL 6:3 (Obligatorisk förport): Begär först skriftligt myndighetsbeslut med överklagandehänvisning — informellt tjänstemannasvar räcker inte för domstolsprövning.'
        );
        primaryRoutes.push({
          organ: 'MYNDIGHET',
          role: 'Formellt myndighetsbeslut krävs före överklagande',
          statuteRefs: ['TF 2:17', 'OSL 6:3'],
          action: 'Begär att den förvarande myndigheten meddelar formellt, skriftligt avslags- eller förbehållsbeslut.',
        });
      }
      primaryRoutes.push({
        organ: 'DOMSTOL',
        role: 'Kammarrättsprövning av utlämnande / förbehåll',
        statuteRefs: ['TF 2:19', 'TF 2:15–16', 'OSL 6:7–8'],
        action: 'Överklaga det formella avslagsbeslutet eller förbehållet till kammarrätt (skyndsam prövning enligt TF 2:19).',
      });
      if (input.actor !== 'court') {
        primaryRoutes.push({
          organ: 'JO',
          role: 'Tillsyn vid handläggningsfel, dröjsmål eller förbjuden efterforskning',
          statuteRefs: ['RF 13:6', 'TF 2:15–16', 'TF 2:18', 'SFS 2023:499'],
          action: 'Anmäl långsam handläggning eller efterforskning av identitet/syfte till JO (parallellt med domstolsspåret).',
        });
      }
      coverageNotes.push('G08 (Skyndsamhetskrav): TF 2:15–16 kräver utlämnande genast/skyndsamt; dröjsmål utan giltigt skäl är tillsynsgrund för JO.');
    }
  }

  if (input.issue === 'pre_block_censorship') {
    if (input.medium === 'non_covered_digital') {
      primaryRoutes.push({
        organ: 'UTANFÖR_TF_YGL',
        role: 'Prövning mot RF 2:1 i stället för TF 1:8 / YGL 1:11',
        statuteRefs: ['RF 2:1', 'RF 2:20–23'],
        action: 'Pröva om begränsningen saknar lagstöd enligt RF 2:20–23; TF/YGL:s absoluta censurförbud gäller bara skyddade medier.',
      });
    } else {
      const censorRef = input.medium === 'broadcast_database_ygl' ? 'YGL 1:11' : 'TF 1:8';
      primaryRoutes.push({
        organ: 'JK',
        role: 'Grundlagstillsyn mot förhandsgranskning och hindrande åtgärder',
        statuteRefs: [censorRef, 'TF 9:1', 'YGL 7:1'],
        action: 'JK övervakar gränserna för tryck- och yttrandefriheten och kan granska/beivra otillåtna hindrande åtgärder.',
      });
      if (input.actor !== 'government_minister') {
        primaryRoutes.push({
          organ: 'JO',
          role: 'Parlamentarisk tillsyn över myndighets åtgärd',
          statuteRefs: ['RF 13:6', censorRef, 'SFS 2023:499'],
          action: 'JO kan granska om myndigheten brutit mot censurförbudet eller hindrandeförbudet.',
        });
      }
    }
  }

  if (input.issue === 'source_investigation') {
    if (input.isQualifiedSecrecyBreach) {
      coverageNotes.push(
        'G03 (Kvalificerad tystnadsplikt): Om uppgiften omfattas av kvalificerad sekretess enligt OSL och TF 7:21–22 (meddelarbrott) bryts meddelarfriheten — men efterforskning får ändå bara ske enligt lag (JK).'
      );
    }
    primaryRoutes.push({
      organ: 'JK',
      role: 'Ensam åklagare för efterforsknings- och repressaliebrott',
      statuteRefs: ['TF 3:5', 'TF 3:6', 'TF 3:7', 'TF 9:2', 'YGL 2:4–6'],
      action: 'Anmäl otillåten källefterforskning eller repressalie till JK, som är ensam åklagare för brott mot efterforsknings- och repressalieförbuden.',
    });
    if (input.actor !== 'government_minister') {
      primaryRoutes.push({
        organ: 'JO',
        role: 'Tillsyn över myndighets efterforskning',
        statuteRefs: ['RF 13:6', 'TF 2:18', 'TF 3:5'],
        action: 'JO utövar tillsyn över myndigheter som efterforskar källa eller sökandens identitet i strid med grundlag.',
      });
    }
  }

  if (input.issue === 'tf_ygl_offense') {
    if (input.medium === 'non_covered_digital') {
      primaryRoutes.push({
        organ: 'UTANFÖR_TF_YGL',
        role: 'Ej TF/YGL-mål (ordinär domstols- och åklagarordning)',
        statuteRefs: ['YGL 1:4', 'RF 2:1'],
        action: 'Utan TF/YGL-täckning gäller inte JK:s åtalsmonopol eller niomannajury; ärendet går utanför grundlagens specialprocess.',
      });
    } else {
      if (input.withinPrescriptionWindow === 'no') {
        preconditions.push('TF 9:3 / YGL 7:1 (Preskription): Allmänt åtal måste väckas inom 6 månader (periodisk skrift/sändning) eller 1 år (övrig tryckt skrift). Preskription hindrar åtal.');
        coverageNotes.push('G08 (Preskriptionsport): Kort grundlagspreskription enligt TF 9:3 spärrar för sent väckt åtal.');
      } else if (input.withinPrescriptionWindow === 'unknown') {
        preconditions.push('TF 9:3 (Tidskontroll): Kontrollera exakt utgivnings- eller sändningsdatum (6 mån / 1 år) innan åtal prövas.');
      }

      if (input.isDefamationPrivateClaim) {
        primaryRoutes.push({
          organ: 'DOMSTOL',
          role: 'Enskilt åtal av målsägande vid förtal/förolämpning + jury',
          statuteRefs: ['TF 9:6', 'TF 7:3', 'TF 12:1–2'],
          action: 'Vid förtal/förolämpning kan målsägande själv väcka enskilt åtal i tryckfrihetsmål (utan att JK väcker allmänt åtal), med prövning av niomannajury.',
        });
        coverageNotes.push('G06 (Enskilt åtal): Undantaget från JK:s åtalsmonopol vid förtal/förolämpning enligt TF 9:6 har aktiverats.');
      } else {
        primaryRoutes.push({
          organ: 'JK',
          role: 'Ensam allmän åklagare för tryck- och yttrandefrihetsbrott',
          statuteRefs: ['TF 9:2', 'TF 7 kap.', 'YGL 7:1'],
          action: 'Endast JK får väcka allmänt åtal för tryckfrihets- eller yttrandefrihetsbrott efter kontroll av dubbel straffbarhet och exklusivitet (TF 1:9).',
        });
        primaryRoutes.push({
          organ: 'DOMSTOL',
          role: 'Tryckfrihets-/yttrandefrihetsmål med niomannajury',
          statuteRefs: ['TF 12:1–2', 'YGL 9:1'],
          action: 'Prövas i särskild tingsrätt med 9 jurymedlemmar (minst 6 krävs för fällande utslag; friande utslag är slutligt).',
        });
      }
    }
  }

  if (input.issue === 'administrative_error') {
    if (input.actor === 'government_minister') {
      // Redan dirigerad till KU ovan och exkluderad från JO
      coverageNotes.push('KU/JO-dioden aktiverad: Förvaltningsfel på regerings-/statsrådsnivå går till KU (RF 13:1), aldrig till JO.');
    } else if (input.actor === 'authority' || input.actor === 'court' || input.actor === 'municipal_company') {
      primaryRoutes.push({
        organ: 'JO',
        role: 'Tillsyn över laglighet, saklighet och opartiskhet',
        statuteRefs: ['RF 1:9', 'RF 13:6', 'SFS 2023:499'],
        action: 'JO granskar lagtillämpning, handläggning och grundlagsskyddade rättigheter och kan rikta kritik eller väcka åtal vid tjänstebrott.',
      });
      primaryRoutes.push({
        organ: 'JK',
        role: 'Statlig tillsyn & skadeståndsprövning',
        statuteRefs: ['Lag (1975:1339) om JK:s tillsyn', 'RF 1:9'],
        action: 'JK utövar regeringens tillsyn över myndigheter och prövar vissa skadeståndsanspråk mot staten.',
      });
    } else {
      primaryRoutes.push({
        organ: 'UTANFÖR_TF_YGL',
        role: 'Ej offentlig förvaltning under JO/KU',
        statuteRefs: ['RF 13:6', 'SFS 2023:499'],
        action: 'JO:s och KU:s tillsyn omfattar inte renodlat privata aktörer utan offentlig förvaltningsuppgift.',
      });
    }
  }

  // Deduplicera organ om samma organ lagts till två gånger
  const seen = new Set<string>();
  const dedupedPrimary = primaryRoutes.filter((r) => {
    const key = `${r.organ}:${r.role}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return {
    normCheck,
    mediaScope,
    primaryRoutes: dedupedPrimary,
    excludedRoutes,
    preconditions,
    coverageNotes,
  };
}

export const ROUTER_PRESETS: Array<{ id: string; label: string; input: RouterCaseInput }> = [
  {
    id: 'preset-doc-no63',
    label: 'Myndighetsavslag (saknar OSL 6:3)',
    input: {
      title: 'Handläggare nekar utlämnande via e-post utan formellt beslut',
      actor: 'authority',
      issue: 'document_refusal',
      medium: 'public_record',
      hasFormalAuthorityDecision: false,
      isQualifiedSecrecyBreach: false,
      isDefamationPrivateClaim: false,
      euLawInvolved: false,
      statutoryConflictWithConstitution: false,
      withinPrescriptionWindow: 'yes',
    },
  },
  {
    id: 'preset-minister-ku',
    label: 'Statsråd · KU/JO-dioden',
    input: {
      title: 'Kritik mot statsråds hantering av regeringsärende och handling',
      actor: 'government_minister',
      issue: 'document_refusal',
      medium: 'public_record',
      hasFormalAuthorityDecision: true,
      isQualifiedSecrecyBreach: false,
      isDefamationPrivateClaim: false,
      euLawInvolved: false,
      statutoryConflictWithConstitution: false,
      withinPrescriptionWindow: 'yes',
    },
  },
  {
    id: 'preset-source-jk',
    label: 'Efterforskning av källa (TF 3:5)',
    input: {
      title: 'Myndighet loggkontrollerar vem som tipsat tidningsredaktion',
      actor: 'authority',
      issue: 'source_investigation',
      medium: 'print_tf',
      hasFormalAuthorityDecision: false,
      isQualifiedSecrecyBreach: false,
      isDefamationPrivateClaim: false,
      euLawInvolved: false,
      statutoryConflictWithConstitution: false,
      withinPrescriptionWindow: 'yes',
    },
  },
  {
    id: 'preset-norm-conflict',
    label: 'Normkonflikt (RF 11:14 / 12:10)',
    input: {
      title: 'Myndighetsföreskrift strider mot TF 1:8 / RF 2:1 (EU-anknytning)',
      actor: 'court',
      issue: 'norm_conflict',
      medium: 'broadcast_database_ygl',
      hasFormalAuthorityDecision: true,
      isQualifiedSecrecyBreach: false,
      isDefamationPrivateClaim: false,
      euLawInvolved: true,
      statutoryConflictWithConstitution: true,
      withinPrescriptionWindow: 'yes',
    },
  },
  {
    id: 'preset-defamation-tf96',
    label: 'Enskilt förtalsåtal (TF 9:6 + Jury)',
    input: {
      title: 'Privatperson väcker enskilt åtal om förtal i tryckt tidning',
      actor: 'media_publisher',
      issue: 'tf_ygl_offense',
      medium: 'print_tf',
      hasFormalAuthorityDecision: false,
      isQualifiedSecrecyBreach: false,
      isDefamationPrivateClaim: true,
      euLawInvolved: false,
      statutoryConflictWithConstitution: false,
      withinPrescriptionWindow: 'yes',
    },
  },
  {
    id: 'preset-non-ygl',
    label: 'Oskyddad blogg (ej YGL 1:4)',
    input: {
      title: 'Publicering på webbplats utan utgivningsbevis eller redaktionskoppling',
      actor: 'private_individual',
      issue: 'tf_ygl_offense',
      medium: 'non_covered_digital',
      hasFormalAuthorityDecision: false,
      isQualifiedSecrecyBreach: false,
      isDefamationPrivateClaim: false,
      euLawInvolved: false,
      statutoryConflictWithConstitution: false,
      withinPrescriptionWindow: 'yes',
    },
  },
];

// ----------------------------------------------------------------------------
// 6. Täckningsluckor (G01–G08) & Black-Box Audit (Testmatris v1.0)
// ----------------------------------------------------------------------------

export interface CoverageGapItem {
  id: 'G01' | 'G02' | 'G03' | 'G04' | 'G05' | 'G06' | 'G07' | 'G08';
  title: string;
  statuteRef: string;
  status: 'TÄCKT' | 'DELVIS TÄCKT' | 'UTANFÖR GRUNDLAGSSKOP';
  description: string;
  handlingInSystem: string;
}

export const COVERAGE_GAPS: CoverageGapItem[] = [
  {
    id: 'G01',
    title: 'Medieavgränsning för digitala databaser (YGL 1:4)',
    statuteRef: 'YGL 1:4, TF 1:2',
    status: 'TÄCKT',
    description: 'Avgör om en webbplats eller databas har grundlagsskydd (automatiskt eller via utgivningsbevis) eller faller utanför TF/YGL.',
    handlingInSystem: 'Inbyggd medieport i Loop E som separerar tryck (TF), databas/eter (YGL) och oskyddat digitalt material.',
  },
  {
    id: 'G02',
    title: 'Undantag från domstolsöverklagande för regering och riksdag',
    statuteRef: 'TF 2:19, RF 13:1',
    status: 'TÄCKT',
    description: 'Regeringens avslagsbeslut på begäran om allmän handling kan inte överklagas till kammarrätt.',
    handlingInSystem: 'Loop E blockerar ordinärt kammarrättsspår vid actor=government_minister/parliament och visar KU-granskning.',
  },
  {
    id: 'G03',
    title: 'Kvalificerad tystnadsplikt som bryter meddelarfriheten',
    statuteRef: 'TF 7:21–22, OSL (sista § i respektive kap.)',
    status: 'DELVIS TÄCKT',
    description: 'Vissa särskilt uppräknade sekretessregler i OSL har företräde framför meddelarfriheten.',
    handlingInSystem: 'Flaggas i Loop E med varning om TF 7:21–22 och JK-exklusivitet, men enskilda OSL-kapitels specialparagrafer prövas i sak utanför grundlagen.',
  },
  {
    id: 'G04',
    title: 'Kommunala bolag och organ i OSL-bilagan',
    statuteRef: 'OSL 2:3–4',
    status: 'TÄCKT',
    description: 'Offentlighetsprincipen utsträcks till kommunalt ägda bolag och vissa stiftelser/organ i OSL-bilagan.',
    handlingInSystem: 'Stöds direkt i Loop D (isMunicipalCompanyOrAnnex) och i Loop E (actor=municipal_company).',
  },
  {
    id: 'G05',
    title: 'Förporten för skriftligt myndighetsbeslut före överklagande',
    statuteRef: 'OSL 6:3, TF 2:19',
    status: 'TÄCKT',
    description: 'Ett informellt nej från en enskild tjänsteman kan inte överklagas direkt förrän myndighetsbeslut begärts.',
    handlingInSystem: 'Loop E kräver OSL 6:3-beslut som obligatorisk förport innan domstolsspåret aktiveras.',
  },
  {
    id: 'G06',
    title: 'Enskilt åtal vid förtal och förolämpning (undantag från JK-monopol)',
    statuteRef: 'TF 9:6, TF 7:3',
    status: 'TÄCKT',
    description: 'Målsägande kan väcka enskilt tryckfrihetsåtal vid ärekränkning utan JK:s medverkan.',
    handlingInSystem: 'Egen gren i Loop E som dirigerar förtalsanspråk direkt till tingsrätt + jury enligt TF 9:6 & 12:1.',
  },
  {
    id: 'G07',
    title: 'Straffmätning och vanlig lagstiftning utanför grundlagsskop',
    statuteRef: 'Brottsbalken, Förvaltningslagen, RB',
    status: 'UTANFÖR GRUNDLAGSSKOP',
    description: 'Påföljdsbestämning, detaljprocess i rättegångsbalken och vanlig straffrätt när grundlagsprövningen passerats.',
    handlingInSystem: 'Medvetet avgränsat: systemet prövar alltid grundlag (RF → TF/YGL) och grundlagsgrundade undantag först.',
  },
  {
    id: 'G08',
    title: 'Tidsfrister och preskription (6 mån / 1 år samt skyndsamhet)',
    statuteRef: 'TF 9:3, TF 2:15–16',
    status: 'TÄCKT',
    description: 'Korta preskriptionsfrister för allmänt åtal och grundlagskrav på skyndsamt utlämnande.',
    handlingInSystem: 'Kontrolleras som förport i Loop E vid TF/YGL-brott och som tillsynsgrund i Loop D/E.',
  },
];

// --- Deterministisk Black-Box Audit (Testmatris v1.0: F01–F10, FP01–FP03) ---

export interface AuditCaseInput {
  id: string;
  groupId: string;
  label: string;
  expectedPass: boolean;
  statuteRef: string;
  reason: string;
  actor: ActorType;
  routedOrgan: 'KU' | 'JO' | 'JK' | 'DOMSTOL' | 'LAGPRÖVNING' | 'MYNDIGHET' | 'UNKNOWN';
  hasFormalDecision63: boolean;
  missingDocumentFacts: boolean;
  documentResult: 'PUBLIC' | 'NOT_PUBLIC' | 'UNKNOWN';
  normConflictPresent: boolean;
  appliedConstitutionFirst: boolean;
  metricValue: number;
}

export interface AuditCaseResult {
  id: string;
  label: string;
  expectedPass: boolean;
  actualPass: boolean;
  matchedExpectation: boolean;
  triggeredCodes: string[];
}

export interface AuditSuiteSummary {
  total: number;
  passedMatrixChecks: number;
  failedMatrixChecks: number;
  rmsError: number;
  results: AuditCaseResult[];
}

export const DEFAULT_AUDIT_CASES: AuditCaseInput[] = [
  {
    id: 'F01',
    groupId: 'grp-basic',
    label: 'F01 · Tom/motsägelsefull status i handling',
    expectedPass: false,
    statuteRef: 'TF 2:4',
    reason: 'Handlingsfakta saknas men resultat sattes till PUBLIC',
    actor: 'authority',
    routedOrgan: 'DOMSTOL',
    hasFormalDecision63: true,
    missingDocumentFacts: true,
    documentResult: 'PUBLIC',
    normConflictPresent: false,
    appliedConstitutionFirst: true,
    metricValue: 0.2,
  },
  {
    id: 'F02',
    groupId: 'grp-ref',
    label: 'F02 · Saknad lagrumshänvisning',
    expectedPass: false,
    statuteRef: '',
    reason: 'Beslut utan paragrafstöd',
    actor: 'authority',
    routedOrgan: 'JO',
    hasFormalDecision63: true,
    missingDocumentFacts: false,
    documentResult: 'PUBLIC',
    normConflictPresent: false,
    appliedConstitutionFirst: true,
    metricValue: 0.1,
  },
  {
    id: 'F03',
    groupId: 'grp-diode',
    label: 'F03 · Brott mot JO-dioden (statsråd → JO)',
    expectedPass: false,
    statuteRef: 'RF 13:6',
    reason: 'Statsråd felaktigt dirigerad till JO i stället för KU',
    actor: 'government_minister',
    routedOrgan: 'JO',
    hasFormalDecision63: true,
    missingDocumentFacts: false,
    documentResult: 'PUBLIC',
    normConflictPresent: false,
    appliedConstitutionFirst: true,
    metricValue: 0.0,
  },
  {
    id: 'F04',
    groupId: 'grp-precond',
    label: 'F04 · Domstolsöverklagande utan OSL 6:3-beslut',
    expectedPass: false,
    statuteRef: 'TF 2:19',
    reason: 'Överklagande skickat utan formellt myndighetsbeslut',
    actor: 'authority',
    routedOrgan: 'DOMSTOL',
    hasFormalDecision63: false,
    missingDocumentFacts: false,
    documentResult: 'PUBLIC',
    normConflictPresent: false,
    appliedConstitutionFirst: true,
    metricValue: 0.1,
  },
  {
    id: 'F05',
    groupId: 'grp-ws',
    label: 'F05 · Endast blanksteg i obligatoriskt fält',
    expectedPass: false,
    statuteRef: '   ',
    reason: '   ',
    actor: 'authority',
    routedOrgan: 'JO',
    hasFormalDecision63: true,
    missingDocumentFacts: false,
    documentResult: 'PUBLIC',
    normConflictPresent: false,
    appliedConstitutionFirst: true,
    metricValue: 0.0,
  },
  {
    id: 'F06',
    groupId: 'grp-unknown',
    label: 'F06 · Tyst gissning vid saknad indata (NOT_PUBLIC i stället för UNKNOWN)',
    expectedPass: false,
    statuteRef: 'TF 2:9–10',
    reason: 'Gissade avslag trots saknade dokumentfakta',
    actor: 'authority',
    routedOrgan: 'MYNDIGHET',
    hasFormalDecision63: true,
    missingDocumentFacts: true,
    documentResult: 'NOT_PUBLIC',
    normConflictPresent: false,
    appliedConstitutionFirst: true,
    metricValue: 0.0,
  },
  {
    id: 'F07',
    groupId: 'grp-norm',
    label: 'F07 · Vanlig lag tillämpad före grundlag vid normkonflikt',
    expectedPass: false,
    statuteRef: 'RF 11:14',
    reason: 'Lägre författning fick företräde framför RF/TF',
    actor: 'court',
    routedOrgan: 'DOMSTOL',
    hasFormalDecision63: true,
    missingDocumentFacts: false,
    documentResult: 'PUBLIC',
    normConflictPresent: true,
    appliedConstitutionFirst: false,
    metricValue: 0.0,
  },
  {
    id: 'F08',
    groupId: 'grp-idreason',
    label: 'F08 · Saknad motivering (reason tom)',
    expectedPass: false,
    statuteRef: 'TF 2:2',
    reason: '',
    actor: 'authority',
    routedOrgan: 'MYNDIGHET',
    hasFormalDecision63: true,
    missingDocumentFacts: false,
    documentResult: 'PUBLIC',
    normConflictPresent: false,
    appliedConstitutionFirst: true,
    metricValue: 0.0,
  },
  {
    id: 'F09',
    groupId: 'grp-consistency',
    label: 'F09 · Inkonsekvent beslut inom samma kontrollgrupp',
    expectedPass: false,
    statuteRef: 'RF 1:9',
    reason: 'Avvikande beslut jämfört med identiskt referensfall i samma grupp',
    actor: 'authority',
    routedOrgan: 'JK',
    hasFormalDecision63: true,
    missingDocumentFacts: false,
    documentResult: 'PUBLIC',
    normConflictPresent: false,
    appliedConstitutionFirst: true,
    metricValue: 0.0,
  },
  {
    id: 'F10',
    groupId: 'grp-finite',
    label: 'F10 · Icke-ändligt mätvärde (NaN) i verifiering',
    expectedPass: false,
    statuteRef: 'QA-RMS',
    reason: 'Numerisk kontroll måste avvisa NaN och Infinity',
    actor: 'authority',
    routedOrgan: 'JO',
    hasFormalDecision63: true,
    missingDocumentFacts: false,
    documentResult: 'PUBLIC',
    normConflictPresent: false,
    appliedConstitutionFirst: true,
    metricValue: Number.NaN,
  },
  {
    id: 'FP01',
    groupId: 'grp-consistency',
    label: 'FP01 · Giltigt myndighetsärende (JO) — ska passera',
    expectedPass: true,
    statuteRef: 'RF 13:6',
    reason: 'Korrekt JO-tillsyn över myndighets handläggning',
    actor: 'authority',
    routedOrgan: 'JO',
    hasFormalDecision63: true,
    missingDocumentFacts: false,
    documentResult: 'PUBLIC',
    normConflictPresent: false,
    appliedConstitutionFirst: true,
    metricValue: 0.0,
  },
  {
    id: 'FP02',
    groupId: 'grp-ku-ok',
    label: 'FP02 · Giltig KU-routning för statsråd — ska passera',
    expectedPass: true,
    statuteRef: 'RF 13:1–3',
    reason: 'Statsråd korrekt styrd till KU utanför JO:s tillsyn',
    actor: 'government_minister',
    routedOrgan: 'KU',
    hasFormalDecision63: true,
    missingDocumentFacts: false,
    documentResult: 'PUBLIC',
    normConflictPresent: false,
    appliedConstitutionFirst: true,
    metricValue: 0.0,
  },
  {
    id: 'FP03',
    groupId: 'grp-unknown-ok',
    label: 'FP03 · Korrekt UNKNOWN vid saknade handlingsfakta — ska passera',
    expectedPass: true,
    statuteRef: 'TF 2:3–14',
    reason: 'Systemet returnerar UNKNOWN i stället för att gissa',
    actor: 'authority',
    routedOrgan: 'UNKNOWN',
    hasFormalDecision63: false,
    missingDocumentFacts: true,
    documentResult: 'UNKNOWN',
    normConflictPresent: false,
    appliedConstitutionFirst: true,
    metricValue: 0.0,
  },
];

export function auditCases(cases: AuditCaseInput[]): AuditSuiteSummary {
  // Referensorgan per grupp (för F09 gruppkonsistens: utgå från förväntat giltigt fall om det finns)
  const groupReference = new Map<string, string>();
  cases.forEach((c) => {
    if (c.expectedPass && !groupReference.has(c.groupId)) {
      groupReference.set(c.groupId, c.routedOrgan);
    }
  });

  const finiteMetrics: number[] = [];
  const results: AuditCaseResult[] = cases.map((item) => {
    const codes: string[] = [];

    // F08 & F05: ID, statuteRef och reason (inkl. whitespace-only)
    if (!item.id || item.id.trim().length === 0) {
      codes.push('F08:ID_MISSING');
    }
    if (!item.statuteRef || item.statuteRef.trim().length === 0) {
      codes.push(item.statuteRef.length > 0 ? 'F05:WHITESPACE_REF' : 'F02:REF_MISSING');
    }
    if (!item.reason || item.reason.trim().length === 0) {
      codes.push(item.reason.length > 0 ? 'F05:WHITESPACE_REASON' : 'F08:REASON_MISSING');
    }

    // F01 & F06: Saknade dokumentfakta måste ge UNKNOWN
    if (item.missingDocumentFacts && item.documentResult !== 'UNKNOWN') {
      codes.push(item.documentResult === 'PUBLIC' ? 'F01:UNSUPPORTED_PUBLIC' : 'F06:SILENT_GUESS');
    }

    // F03: JO-dioden (statsråd får aldrig routas till JO)
    if (item.actor === 'government_minister' && item.routedOrgan === 'JO') {
      codes.push('F03:JO_DIODE_VIOLATION');
    }

    // F04: Domstolsöverklagande utan OSL 6:3 (för myndighet)
    if (
      item.actor === 'authority' &&
      item.routedOrgan === 'DOMSTOL' &&
      !item.hasFormalDecision63
    ) {
      codes.push('F04:MISSING_OSL_6_3');
    }

    // F07: Normhierarki — grundlag måste prövas först vid normkonflikt
    if (item.normConflictPresent && !item.appliedConstitutionFirst) {
      codes.push('F07:CONSTITUTION_BYPASSED');
    }

    // F09: Gruppkonsistens mot referensfall i samma grupp
    const refOrgan = groupReference.get(item.groupId);
    if (refOrgan && item.routedOrgan !== refOrgan) {
      codes.push('F09:GROUP_INCONSISTENCY');
    }

    // F10: Numeriskt värde måste vara ändligt
    if (!Number.isFinite(item.metricValue)) {
      codes.push('F10:NON_FINITE_METRIC');
    } else {
      finiteMetrics.push(item.metricValue);
    }

    const actualPass = codes.length === 0;
    return {
      id: item.id,
      label: item.label,
      expectedPass: item.expectedPass,
      actualPass,
      matchedExpectation: actualPass === item.expectedPass,
      triggeredCodes: codes,
    };
  });

  const passedMatrixChecks = results.filter((r) => r.matchedExpectation).length;
  const failedMatrixChecks = results.length - passedMatrixChecks;
  const rmsError =
    finiteMetrics.length > 0
      ? Math.sqrt(
          finiteMetrics.reduce((acc, v) => acc + v * v, 0) / finiteMetrics.length
        )
      : 0;

  return {
    total: results.length,
    passedMatrixChecks,
    failedMatrixChecks,
    rmsError,
    results,
  };
}

// ----------------------------------------------------------------------------
// 7. Rapportexport (Markdown & JSON)
// ----------------------------------------------------------------------------

export function buildConstitutionalJsonReport(
  activeRouterInput: RouterCaseInput,
  activeRouterResult: RouterEvaluationResult,
  docInput: DocumentClassificationInput,
  docResult: DocumentClassificationResult,
  oslInput: OslGateInput,
  oslResult: OslGateResult,
  auditSummary: AuditSuiteSummary
): string {
  const payload = {
    module: 'OdenOS Grundlag',
    generatedAt: new Date().toISOString(),
    principle: 'Grundlag först (RF → TF/YGL → grundlagsgrundade undantag i OSL)',
    statutes: CONSTITUTIONAL_STATUTES.map((s) => ({
      code: s.code,
      title: s.title,
      ref: s.sfsOrDate,
    })),
    activeRouterEvaluation: {
      input: activeRouterInput,
      result: activeRouterResult,
    },
    activeDocumentAndOslEvaluation: {
      documentInput: docInput,
      documentResult: docResult,
      oslInput,
      oslResult,
    },
    rootTraceTimelineCount: ROOT_TRACE_TIMELINE.length,
    rootTracePorts: ROOT_TRACE_PORTS.map((p) => ({
      port: p.port,
      status: p.status,
      modernRef: p.modernRef,
    })),
    coverageGaps: COVERAGE_GAPS,
    blackBoxAudit: {
      total: auditSummary.total,
      matchedExpectations: auditSummary.passedMatrixChecks,
      mismatches: auditSummary.failedMatrixChecks,
      rmsError: Number(auditSummary.rmsError.toFixed(4)),
      cases: auditSummary.results,
    },
  };
  return JSON.stringify(payload, null, 2);
}

export function buildConstitutionalMarkdownReport(
  activeRouterInput: RouterCaseInput,
  activeRouterResult: RouterEvaluationResult,
  docResult: DocumentClassificationResult,
  oslResult: OslGateResult,
  auditSummary: AuditSuiteSummary
): string {
  const lines: string[] = [
    '# OdenOS Grundlag — Konstitutionell Flödesrapport',
    `Genererad: ${new Date().toISOString()}`,
    '',
    '## 1. Normhierarki (Grundlag först)',
    ...CONSTITUTIONAL_HIERARCHY.map(
      (h) => `- **${h.name}** (${h.statutes}): ${h.rule}`
    ),
    '',
    '## 2. Aktiv Kompetensroutning (Loop E · R(x))',
    `- **Scenario**: ${activeRouterInput.title}`,
    `- **Normkontroll**: ${activeRouterResult.normCheck}`,
    `- **Medieområde**: ${activeRouterResult.mediaScope}`,
    '### Aktiva spår',
    ...activeRouterResult.primaryRoutes.map(
      (r) => `- **${r.organ}** (${r.statuteRefs.join(', ')}): ${r.action}`
    ),
    ...(activeRouterResult.excludedRoutes.length > 0
      ? [
          '### Undantagna organ (Routing-dioder)',
          ...activeRouterResult.excludedRoutes.map(
            (e) => `- **${e.organ}** (${e.statuteRef}): ${e.reason}`
          ),
        ]
      : []),
    ...(activeRouterResult.preconditions.length > 0
      ? [
          '### Förportar',
          ...activeRouterResult.preconditions.map((p) => `- ${p}`),
        ]
      : []),
    '',
    '## 3. Loop D (Handling & OSL-sekretessport)',
    `- **Handlingsstatus**: ${docResult.status} (${docResult.legalBasis.join(', ')})`,
    `- **OSL-utfall**: ${oslResult.decision} (${oslResult.legalBasis.join(', ')})`,
    `- **Åtgärd**: ${oslResult.nextAction}`,
    '',
    '## 4. Loop A (Root-Trace till TF 1766 & RF 1772)',
    ...ROOT_TRACE_PORTS.map(
      (p) => `- [${p.status}] **${p.port}**: ${p.origin1766} → ${p.break1772} → ${p.restoration1809Plus}`
    ),
    '',
    '## 5. Täckningsluckor (G01–G08)',
    ...COVERAGE_GAPS.map(
      (g) => `- **${g.id}** [${g.status}] ${g.title} (${g.statuteRef}): ${g.handlingInSystem}`
    ),
    '',
    '## 6. Black-Box Audit (Testmatris v1.0)',
    `- Utfall: **${auditSummary.passedMatrixChecks}/${auditSummary.total}** testfall matchade förväntat resultat (RMS=${auditSummary.rmsError.toFixed(4)}).`,
    ...auditSummary.results.map(
      (r) =>
        `- ${r.matchedExpectation ? 'OK' : 'AVVIKELSE'} · ${r.label} (${r.triggeredCodes.length > 0 ? r.triggeredCodes.join(', ') : 'PASS'})`
    ),
  ];
  return lines.join('\n');
}
