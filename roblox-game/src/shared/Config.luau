-- ============================================================
--  RÉGLAGES DU JEU : c'est le seul fichier à modifier au quotidien
-- ============================================================
local Config = {}

-- ---------- MONÉTISATION ----------
-- Crée chaque pass / produit sur create.roblox.com puis colle son ID ici.
-- id = 0  ->  "Bientôt" en jeu réel, et GRATUIT dans Studio pour pouvoir tester.
-- `price` ne sert que d'affichage de secours : le vrai prix est lu sur Roblox.
Config.Passes = {
	{ key = "Starter", id = 0, price = 99, icon = "🎁" },
	{ key = "DoubleCash", id = 0, price = 249, icon = "💰" },
	{ key = "AutoCollect", id = 0, price = 149, icon = "🧲" },
	{ key = "ExtraSlots", id = 0, price = 199, icon = "🏠" },
	{ key = "LongLock", id = 0, price = 99, icon = "🔒" },
	{ key = "VIP", id = 0, price = 399, icon = "👑" },
}
Config.Products = {
	{ key = "WakeGiant", id = 0, price = 29, icon = "📢" },
	{ key = "SleepGiant", id = 0, price = 49, icon = "💤" },
	{ key = "CashSmall", id = 0, price = 25, icon = "💵", minutes = 15, minimum = 1000 },
	{ key = "CashMedium", id = 0, price = 79, icon = "💸", minutes = 60, minimum = 6000 },
	{ key = "CashLarge", id = 0, price = 299, icon = "🏦", minutes = 300, minimum = 40000 },
}

-- ---------- CODES CADEAUX (à partager sur TikTok / YouTube / Discord) ----------
-- Récompense = minutes de revenus (avec un minimum garanti).
Config.Codes = {
	RELEASE = { minutes = 10, minimum = 500 },
	GIANT = { minutes = 15, minimum = 1000 },
	SLEEPY = { minutes = 20, minimum = 2000 },
}

-- ---------- LE GÉANT ----------
Config.Giant = {
	SleepMin = 16,
	SleepMax = 28,
	MinSleep = 7, -- jamais deux réveils plus rapprochés que ça
	Warning = 2, -- secondes d'avertissement
	Awake = 4,
	Grace = 0.6, -- tolérance pour le temps de réaction et la latence
	MoveTolerance = 3, -- studs
	SleepPotion = 60, -- durée du produit "SleepGiant"
}

-- ---------- JOUEUR ----------
Config.BaseSpeed = 20
Config.MaxSpeedLevel = 80
Config.SpeedCostBase = 50
Config.SpeedCostGrowth = 1.38
Config.CarrySlow = 0.88

-- ---------- BASES ----------
Config.BaseCount = 8 -- = nombre max de joueurs à régler sur la page du jeu
Config.StartSlots = 6
Config.MaxSlots = 14
Config.ExtraSlotsPass = 2
Config.LockTime = 60
Config.LockTimePass = 100
Config.StealHold = 3
Config.NewbieProtection = 600 -- secondes de jeu pendant lesquelles on ne peut pas être volé
Config.SellMinutes = 1

-- ---------- PROGRESSION ----------
Config.RebirthBase = 400000
Config.RebirthGrowth = 12
Config.RebirthBonus = 0.5
Config.IndexBonus = 0.02
Config.FriendBonus = 0.1
Config.FriendMax = 4
Config.OfflineRate = 0.25
Config.OfflineMaxHours = 4

-- Cadeaux de connexion quotidienne, en minutes de revenus
Config.Daily = {
	{ minutes = 5, minimum = 250 },
	{ minutes = 10, minimum = 600 },
	{ minutes = 15, minimum = 1500 },
	{ minutes = 20, minimum = 3000 },
	{ minutes = 30, minimum = 6000 },
	{ minutes = 45, minimum = 12000 },
	{ minutes = 90, minimum = 30000 },
}

-- ---------- ÉVÉNEMENTS DE SERVEUR ----------
Config.EventEvery = 420
Config.EventDuration = 100
Config.Events = {
	{ key = "GoldenNight", mutation = "Golden", chance = 0.45 },
	{ key = "RainbowDream", mutation = "Rainbow", chance = 0.15 },
	{ key = "DeepSleep", sleep = 2 },
}

-- ---------- ZONES ----------
Config.ZoneLength = 150
Config.ValleyHalfWidth = 60
Config.Zones = {
	{ name = "Sleepy Meadow", minSpeed = 20, noise = 3, orbs = 0, ground = Color3.fromRGB(126, 217, 120), accent = Color3.fromRGB(88, 180, 96) },
	{ name = "Candy Cushions", minSpeed = 26, noise = 6, orbs = 1, ground = Color3.fromRGB(255, 176, 214), accent = Color3.fromRGB(255, 111, 165) },
	{ name = "Frosty Blankets", minSpeed = 34, noise = 10, orbs = 2, ground = Color3.fromRGB(190, 232, 255), accent = Color3.fromRGB(104, 178, 240) },
	{ name = "Lava Lullaby", minSpeed = 44, noise = 15, orbs = 2, ground = Color3.fromRGB(92, 58, 62), accent = Color3.fromRGB(255, 106, 44) },
	{ name = "Crystal Snore", minSpeed = 56, noise = 21, orbs = 3, ground = Color3.fromRGB(143, 112, 224), accent = Color3.fromRGB(94, 240, 232) },
	{ name = "Nightmare Void", minSpeed = 72, noise = 30, orbs = 3, ground = Color3.fromRGB(40, 32, 74), accent = Color3.fromRGB(216, 76, 255) },
}
Config.SpawnsPerZone = 7
Config.CreatureLife = { 50, 90 }

Config.Mutations = {
	Golden = { mult = 2, chance = 0.05, color = Color3.fromRGB(255, 205, 50) },
	Diamond = { mult = 4, chance = 0.015, color = Color3.fromRGB(120, 235, 255) },
	Rainbow = { mult = 8, chance = 0.004, color = Color3.fromRGB(255, 90, 200) },
}
Config.MutationOrder = { "Rainbow", "Diamond", "Golden" }

return Config
