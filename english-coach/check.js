// Correcteur local : repère les erreurs fréquentes des francophones, sans rien envoyer nulle part.
const CHECK = (() => {
  const IRR = { go:"went", goes:"went", see:"saw", eat:"ate", have:"had", has:"had", take:"took", come:"came", buy:"bought", make:"made", do:"did", get:"got", meet:"met", find:"found", leave:"left", drink:"drank", write:"wrote", speak:"spoke", think:"thought", work:"worked", play:"played", watch:"watched", visit:"visited", call:"called", start:"started", finish:"finished", stay:"stayed", cook:"cooked", walk:"walked" };
  const BACK = {}; for (const k in IRR) if (!/^(goes|has)$/.test(k)) BACK[IRR[k]] = k; BACK.gone = "go"; BACK.seen = "see";
  const S3 = { go:"goes", have:"has", do:"does", want:"wants", like:"likes", need:"needs", work:"works", live:"lives", say:"says", make:"makes", take:"takes", think:"thinks", know:"knows", come:"comes", speak:"speaks", play:"plays", love:"loves", get:"gets", eat:"eats", look:"looks", help:"helps", cost:"costs", start:"starts", feel:"feels" };
  const ING = { see:"seeing", meet:"meeting", work:"working", hear:"hearing", go:"going", visit:"visiting", learn:"learning", play:"playing", read:"reading", cook:"cooking", travel:"travelling", watch:"watching", speak:"speaking", talk:"talking", start:"starting", be:"being", have:"having" };
  const CMP = { good:"better", bad:"worse", easy:"easier", big:"bigger", small:"smaller", cheap:"cheaper", old:"older", young:"younger", fast:"faster", nice:"nicer", happy:"happier", long:"longer", short:"shorter", high:"higher", low:"lower", strong:"stronger" };
  const N = "(\\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|many|several|a few)";
  const any = o => "(" + Object.keys(o).join("|") + ")";
  const R = [
    [/\b(I am|I'm|you are|we are|they are|he is|she is) agree\b/i, m => ({ "i am":"I agree", "i'm":"I agree", "you are":"you agree", "we are":"we agree", "they are":"they agree", "he is":"he agrees", "she is":"she agrees" })[m[1].toLowerCase()], "« agree » est déjà un verbe, sans « be ».", "present"],
    [new RegExp("\\bI have " + N + "([- ]\\w+)? years( old)?\\b(?! (?:of|experience))", "i"), m => `I'm ${m[1]}${m[2] || ""} years old`, "L'âge se dit avec « be ».", "fauxamis"],
    [/\bI have (hungry|cold|hot|thirsty|afraid|sleepy|right|wrong)\b/i, "I'm $1", "Avoir faim, froid, peur, raison : en anglais, on « est ».", "fauxamis"],
    [new RegExp("\\b(I|we|you|they) (work|live|know|wait|learn|study)\\b(.{0,40}?) (?:since|for) " + N + " (years|months|weeks|days|hours|minutes)\\b", "i"), m => `${m[1]}'ve ${{ work:"worked", live:"lived", know:"known", wait:"waited", learn:"learned", study:"studied" }[m[2].toLowerCase()]}${m[3]} for ${m[4]} ${m[5]}`, "Ça dure encore : have + participe, et « for » pour une durée.", "perfect"],
    [new RegExp("\\b(I|we|you|they)(?: am| are|'m|'re) (\\w+ing)\\b(.{0,40}?) since " + N + " (years|months|weeks|days|hours|minutes)\\b", "i"), m => `${m[1]}'ve been ${m[2]}${m[3]} for ${m[4]} ${m[5]}`, "Ça dure encore : have been + -ing, et « for » pour une durée.", "perfect"],
    [new RegExp("\\bsince " + N + " (years|months|weeks|days|hours|minutes)\\b(?! ago)", "i"), "for $1 $2", "« for » pour une durée, « since » pour un point de départ.", "perfect"],
    [new RegExp("\\bdidn't (" + Object.keys(BACK).join("|") + ")\\b", "i"), m => "didn't " + BACK[m[1].toLowerCase()], "Après « did », le verbe reprend sa forme simple.", "preterit"],
    [new RegExp("\\bdid (you|he|she|we|they|it|I) (" + Object.keys(BACK).filter(x => x !== "did").join("|") + ")\\b", "i"), m => `did ${m[1]} ${BACK[m[2].toLowerCase()]}`, "Après « did », le verbe reprend sa forme simple.", "preterit"],
    [/\b(I|you|he|she|we|they) (?:have|has) (seen|gone|eaten|done|met|bought|been) (.{0,40}?)\b(yesterday|last (?:week|month|year|night)|\w+ (?:days|weeks|years|months) ago)\b/i, m => `${m[1]} ${{ seen:"saw", gone:"went", eaten:"ate", done:"did", met:"met", bought:"bought", been:/^(I|he|she)$/i.test(m[1]) ? "was" : "were" }[m[2].toLowerCase()]} ${m[3]}${m[4]}`, "Une date précise impose le passé simple.", "preterit"],
    [/\b(can|must|should|could|might|will) to (?=\w)/i, "$1 ", "Pas de « to » après can, must, should, could, might, will.", "modaux"],
    [/\bif (I|you|he|she|we|they|it) (would|will) (have|be|go|know|come|do|see)\b/i, m => `if ${m[1]} ${m[2].toLowerCase() === "will" ? (/^(he|she|it)$/i.test(m[1]) ? { be:"is" }[m[3]] || S3[m[3]] || m[3] + "s" : m[3] === "be" ? (m[1] === "I" ? "am" : "are") : m[3]) : { have:"had", be:"were", go:"went", know:"knew", come:"came", do:"did", see:"saw" }[m[3].toLowerCase()]}`, "Jamais « will » ni « would » juste après « if ».", "conditionnel"],
    [/\b(informations|advices|furnitures|luggages|homeworks|equipments|knowledges)\b/i, m => m[0].slice(0, -1), "Ce nom ne se compte pas : jamais de « s ».", "quantite"],
    [/\ban? (information|advice|news|furniture|luggage)\b/i, "some $1", "Ce nom ne se compte pas : dis « some ».", "quantite"],
    [/\bpeople (is|was|has)\b/i, m => "people " + { is:"are", was:"were", has:"have" }[m[1].toLowerCase()], "« people » est un pluriel.", "quantite"],
    [/\bmuch (people|friends|things|times|problems|questions|cars|customers|children|books)\b/i, "many $1", "Ce qui se compte prend « many ».", "quantite"],
    [new RegExp("\\bthere is (two|three|four|five|six|ten|many|several|a lot of people)\\b", "i"), "there are $1", "Pluriel : « there are ».", "quantite"],
    [new RegExp("\\bmore " + any(CMP) + "\\b(?! than one)", "i"), m => CMP[m[1].toLowerCase()], "Adjectif court ou irrégulier : pas de « more ».", "comparatif"],
    [/\b(depends?|depending) (of|from)\b/i, "$1 on", "On dit « depend on ».", "prepositions"],
    [/\bit's depends?\b/i, "it depends", "« depend » est un verbe : it depends.", "present"],
    [/\b(listen|listening|listened) (?!to\b|and\b|when\b|then\b|for\b)(music|the|him|her|me|them|a|my|your|podcasts?|radio)\b/i, "$1 to $2", "On écoute « à » quelque chose : listen to.", "prepositions"],
    [/\bexplain (me|you|him|her|us|them)\b/i, "explain to $1", "explain something to someone.", "prepositions"],
    [/\bdiscuss(ed|ing)? about\b/i, "discuss$1", "« discuss » s'emploie sans « about ».", "prepositions"],
    [/\bresponsible of\b/i, "responsible for", "responsible for.", "prepositions"], [/\binterested (by|for)\b/i, "interested in", "interested in.", "prepositions"], [/\bmarried with\b/i, "married to", "married to.", "prepositions"], [/\bdespite of\b/i, "despite", "« despite » sans « of ».", "prepositions"],
    [/\barrived? to\b/i, m => m[0].replace(/to$/i, "in"), "arrive in une ville, arrive at un lieu.", "prepositions"], [/\b(good|bad) in (english|maths|sports?|cooking|french)\b/i, "$1 at $2", "good at.", "prepositions"],
    [/\b(on|in) the (monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i, m => "on " + m[2][0].toUpperCase() + m[2].slice(1), "Un jour : « on Monday », sans article.", "prepositions"],
    [/\bwants? that (I|you|he|she|we|they)\b/i, m => (/^wants/i.test(m[0]) ? "wants " : "want ") + { i:"me to", you:"you to", he:"him to", she:"her to", we:"us to", they:"them to" }[m[1].toLowerCase()], "want + personne + to.", "gerondif"],
    [new RegExp("\\blook(ing)? forward to " + any(ING) + "\\b", "i"), m => `look${m[1] || ""} forward to ${ING[m[2].toLowerCase()]}`, "Ici « to » est une préposition : verbe en -ing.", "gerondif"],
    [new RegExp("\\b(enjoy|avoid|finish|mind) to " + any(ING) + "\\b", "i"), m => `${m[1]} ${ING[m[2].toLowerCase()]}`, "enjoy, avoid, finish, mind + -ing.", "gerondif"],
    [/\b(do|did|doing|done) (a|an|the|some|many) (mistakes?|decisions?|efforts?|choices?)\b/i, m => `${{ do:"make", did:"made", doing:"making", done:"made" }[m[1].toLowerCase()]} ${m[2]} ${m[3]}`, "make a mistake, a decision, an effort.", "vocabulaire"],
    [/\b(assist|assisted|assisting) (to|at)\b/i, m => ({ assist:"attend", assisted:"attended", assisting:"attending" })[m[1].toLowerCase()], "assist = aider. Assister à = attend.", "fauxamis"],
    [/\baccording to me\b/i, "in my opinion", "« according to me » ne se dit pas.", "fauxamis"], [/\bhow do you call\b/i, "what do you call", "What do you call this?", "questions"],
    [/\bpersons\b/i, "people", "Le pluriel courant de person est people.", "vocabulaire"], [/\ball the days\b/i, "every day", "Tous les jours : every day.", "naturel"], [/\bthe most of\b/i, "most of", "La plupart de : most of.", "articles"],
    [/\b(where|when|why|how|what) (you|they|we) (live|work|want|go|do|like|think|need|come)\b(?=[^.]*\?)/i, "$1 do $2 $3", "La question a besoin de « do ».", "questions"],
    [/\bI am here since\b/i, "I've been here since", "Ça dure encore : present perfect.", "perfect"], [/\bsaid (me|him|her|us|them)\b/i, "told $1", "tell + personne : he told me.", "discours"],
    [/\bI (goed|eated|buyed|taked|comed|thinked|maked|seed|writed|speaked)\b/i, m => "I " + { goed:"went", eated:"ate", buyed:"bought", taked:"took", comed:"came", thinked:"thought", maked:"made", seed:"saw", writed:"wrote", speaked:"spoke" }[m[1].toLowerCase()], "Verbe irrégulier au passé.", "preterit"],
    [/\ba (apple|hour|idea|important|interesting|old|easy|umbrella|engineer|email|office|example|orange|expensive|umbrella)\b/i, "an $1", "« an » devant un son voyelle.", "articles"]
  ];
  return text => {
    let t = " " + text.trim() + " "; const errors = [];
    const hit = (wrong, right, why, tag) => { if (wrong.trim().toLowerCase() !== right.trim().toLowerCase()) errors.push({ wrong:wrong.trim(), right:right.trim(), why, tag }); };
    for (const [re, to, why, tag] of R) for (let k = 0; k < 3; k++) { const m = re.exec(t); if (!m) break; const r = typeof to === "string" ? to.replace(/\$(\d)/g, (_, i) => m[i] || "") : to(m); if (!r || r.toLowerCase() === m[0].toLowerCase()) break; hit(m[0], r, why, tag); t = t.slice(0, m.index) + r + t.slice(m.index + m[0].length); }
    // He go -> he goes, sauf après un auxiliaire
    t = t.replace(new RegExp("(\\S+)?(\\s)(he|she|it) " + any(S3) + "\\b", "gi"), (a, before, sp, p, v) => { if (/^(did|does|do|can|could|will|would|should|must|may|might|let|make|made|help|see|saw|that|if|is|was|didn't|doesn't|to)$/i.test((before || "").replace(/\W+$/, "")) || /\b(suggest\w*|insist\w*|recommend\w*)\b/i.test(t)) return a; const r = p + " " + S3[v.toLowerCase()]; hit(p + " " + v, r, "Avec he, she, it, le verbe prend un « s ».", "personne3"); return (before || "") + sp + r; });
    t = t.replace(/\b(he|she|it) don't\b/gi, (a, p) => { hit(a, p + " doesn't", "Avec he, she, it : « doesn't ».", "personne3"); return p + " doesn't"; });
    // Présent + yesterday -> passé, phrase par phrase
    t = t.split(/(?<=[.!?])/).map(s => /\b(yesterday|last (week|month|year|night|weekend|summer)|\w+ (days|weeks|months|years) ago)\b/i.test(s) ? s.replace(new RegExp("\\b(I|you|he|she|we|they) " + any(IRR) + "\\b", "gi"), (a, p, v) => { const r = p + " " + IRR[v.toLowerCase()]; hit(a, r, "L'action est passée et datée : passé simple.", "preterit"); return r; }) : s).join("");
    t = t.trim().replace(/\s{2,}/g, " ").replace(/\bi\b/g, "I").replace(/\bi'/g, "I'"); t = t[0] ? t[0].toUpperCase() + t.slice(1) : t;
    return { better:t, errors };
  };
})();
