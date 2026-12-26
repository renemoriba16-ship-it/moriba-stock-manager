-- Textes EN (langue par défaut, public mondial) et FR (détecté automatiquement).
local Locale = {}

local T = {
	-- géant
	giantSleep = { "Sleeping… sneak!", "Il dort… avance !" },
	giantWarn = { "He's stirring…", "Il remue…" },
	giantAwake = { "DON'T MOVE!", "NE BOUGE PLUS !" },
	noise = { "NOISE", "BRUIT" },
	-- messages
	caughtGiant = { "👁️ The giant saw you move!", "👁️ Le géant t'a vu bouger !" },
	caughtOrb = { "💥 Popped by a dream bubble!", "💥 Touché par une bulle de rêve !" },
	caughtLoot = { "You dropped %s!", "Tu as lâché %s !" },
	needSpeed = { "🏃 You need %d speed for this zone!", "🏃 Il faut %d de vitesse pour cette zone !" },
	baseFull = { "🏠 Base full! Sell a creature or rebirth.", "🏠 Base pleine ! Vends une créature ou renais." },
	alreadyCarrying = { "Your hands are full!", "Tu portes déjà quelque chose !" },
	placed = { "✅ %s is home! +$%s/s", "✅ %s est à la maison ! +$%s/s" },
	collected = { "💰 +$%s", "💰 +$%s" },
	sold = { "Sold %s for $%s", "%s vendu pour $%s" },
	noCash = { "Not enough cash!", "Pas assez d'argent !" },
	locked = { "🔒 Base locked for %ds", "🔒 Base verrouillée pour %ds" },
	baseLocked = { "🔒 This base is locked!", "🔒 Cette base est verrouillée !" },
	newbie = { "🍼 This player is new — protected for now.", "🍼 Ce joueur débute : il est protégé." },
	protected = { "✨ This creature can't be stolen.", "✨ Cette créature ne peut pas être volée." },
	alarm = { "🚨 %s is stealing your %s! Hit them with your pillow!", "🚨 %s te vole %s ! Frappe-le avec ton oreiller !" },
	stolenFrom = { "😭 %s stole your %s!", "😭 %s t'a volé %s !" },
	returned = { "😌 Your %s came back.", "😌 Ton %s est revenu." },
	stealing = { "🤫 Run! Bring it to your base!", "🤫 Cours ! Ramène-le à ta base !" },
	hitYou = { "🪶 %s pillow-smacked you!", "🪶 %s t'a mis un coup d'oreiller !" },
	saved = { "🪶 Bonk! You stopped a thief.", "🪶 Boum ! Voleur arrêté." },
	offline = { "🌙 Your creatures earned $%s while you slept!", "🌙 Tes créatures ont gagné $%s pendant ton absence !" },
	rare = { "✨ %s %s appeared in %s!", "✨ %s %s est apparu : %s !" },
	eventStart = { "🌟 EVENT: %s!", "🌟 ÉVÉNEMENT : %s !" },
	wokeBy = { "📢 %s WOKE THE GIANT!", "📢 %s A RÉVEILLÉ LE GÉANT !" },
	sleepBy = { "💤 %s put the giant to sleep for everyone!", "💤 %s a endormi le géant pour tout le monde !" },
	rebirthDone = { "🔄 REBIRTH %d! Income boosted!", "🔄 RENAISSANCE %d ! Revenus augmentés !" },
	codeOk = { "🎉 Code accepted! +$%s", "🎉 Code accepté ! +$%s" },
	codeBad = { "Invalid code", "Code invalide" },
	codeUsed = { "Code already used", "Code déjà utilisé" },
	dailyOk = { "🎁 Day %d reward: +$%s", "🎁 Cadeau du jour %d : +$%s" },
	thanks = { "💖 Thank you! %s is active.", "💖 Merci ! %s est actif." },
	soon = { "Coming soon!", "Bientôt disponible !" },
	starterWait = { "🎁 Free a slot to receive Sir Pillowton!", "🎁 Libère une place pour recevoir Sir Pillowton !" },
	dataWait = { "Loading your save…", "Chargement de ta sauvegarde…" },
	-- événements
	GoldenNight = { "Golden Night", "Nuit dorée" },
	RainbowDream = { "Rainbow Dream", "Rêve arc-en-ciel" },
	DeepSleep = { "Deep Sleep", "Sommeil profond" },
	-- interface
	grab = { "Grab", "Attraper" },
	sell = { "Sell", "Vendre" },
	steal = { "Steal", "Voler" },
	shop = { "Shop", "Boutique" },
	index = { "Index", "Index" },
	rebirth = { "Rebirth", "Renaître" },
	gifts = { "Gifts", "Cadeaux" },
	speedBtn = { "Speed %d → %d", "Vitesse %d → %d" },
	maxed = { "MAX", "MAX" },
	perSec = { "+$%s/s", "+$%s/s" },
	friends = { "👥 Friends: +%d%% cash", "👥 Amis : +%d%% d'argent" },
	invite = { "👥 Invite friends: +10% cash each", "👥 Invite des amis : +10% chacun" },
	rebirthInfo = {
		"Reset your cash and speed.\nKeep all your creatures!\n\n💰 Income x%s → x%s\n🏠 Slots %d → %d",
		"Ton argent et ta vitesse repartent à zéro.\nTu gardes toutes tes créatures !\n\n💰 Revenus x%s → x%s\n🏠 Places %d → %d",
	},
	rebirthBtn = { "REBIRTH — $%s", "RENAÎTRE — $%s" },
	indexInfo = { "%d / %d found  •  +%d%% income", "%d / %d trouvées  •  +%d%% de revenus" },
	daily = { "Daily reward — day %d", "Cadeau du jour — jour %d" },
	claim = { "CLAIM", "RÉCUPÉRER" },
	tomorrow = { "Come back tomorrow!", "Reviens demain !" },
	codeHint = { "Enter code…", "Entre un code…" },
	redeem = { "REDEEM", "VALIDER" },
	owned = { "OWNED", "ACQUIS" },
	newFound = { "NEW DISCOVERY!", "NOUVELLE DÉCOUVERTE !" },
	-- tutoriel
	tut0 = { "👉 Follow the arrow and grab a creature!", "👉 Suis la flèche et attrape une créature !" },
	tut1 = { "🏠 Bring it to your base! If the giant opens his eyes, STOP!", "🏠 Ramène-la à ta base ! Si le géant ouvre les yeux, STOP !" },
	tut2 = { "💰 Step on the gold pad to collect your cash!", "💰 Marche sur la dalle dorée pour encaisser !" },
	tut3 = { "⚡ Buy speed to reach better zones!", "⚡ Achète de la vitesse pour aller plus loin !" },
	-- boutique
	Starter = { "Starter Pack", "Pack Starter" },
	StarterD = { "Sir Pillowton (can't be stolen, always earns as much as your best creature) + $5K", "Sir Pillowton (impossible à voler, rapporte autant que ta meilleure créature) + $5K" },
	DoubleCash = { "2x Cash", "Argent x2" },
	DoubleCashD = { "Doubles all income, forever", "Double tous tes revenus, pour toujours" },
	AutoCollect = { "Auto Collect", "Collecte auto" },
	AutoCollectD = { "Cash goes straight to your wallet", "L'argent arrive directement dans ta poche" },
	ExtraSlots = { "+2 Slots", "+2 places" },
	ExtraSlotsD = { "Room for 2 more creatures (max 14 in total)", "De la place pour 2 créatures de plus (14 au maximum)" },
	LongLock = { "Super Lock", "Super verrou" },
	LongLockD = { "Base lock lasts 100s instead of 60s", "Ta base reste fermée 100s au lieu de 60s" },
	VIP = { "VIP", "VIP" },
	VIPD = { "+20% cash, golden name and golden pillow", "+20% d'argent, nom doré et oreiller doré" },
	WakeGiant = { "Wake the Giant!", "Réveiller le géant !" },
	WakeGiantD = { "Surprise everyone in the valley", "Surprends tout le monde dans la vallée" },
	SleepGiant = { "Sleeping Potion", "Potion de sommeil" },
	SleepGiantD = { "The giant sleeps 60s for the whole server", "Le géant dort 60s pour tout le serveur" },
	CashSmall = { "Cash Pouch", "Bourse" },
	CashMedium = { "Cash Chest", "Coffre" },
	CashLarge = { "Cash Vault", "Chambre forte" },
	cashD = { "Get $%s right now", "Reçois $%s tout de suite" },
	-- monde
	board = { "🏆 TOP EARNERS", "🏆 MEILLEURS JOUEURS" },
}

function Locale.get(lang, key, ...)
	local e = T[key]
	if not e then
		return key
	end
	local s = if lang == "fr" then e[2] else e[1]
	if select("#", ...) > 0 then
		return string.format(s, ...)
	end
	return (string.gsub(s, "%%%%", "%%"))
end

function Locale.has(key)
	return T[key] ~= nil
end

Locale.Table = T
return Locale
