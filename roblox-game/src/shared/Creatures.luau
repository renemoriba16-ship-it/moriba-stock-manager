-- Liste des créatures. Pour en ajouter une (mise à jour hebdo !), copie une ligne :
-- id unique (ne jamais le renommer ensuite : il est sauvegardé), zone, poids d'apparition, revenu/s.
local function rgb(r, g, b)
	return Color3.fromRGB(r, g, b)
end

local Creatures = {}

Creatures.Rarities = {
	Common = { order = 1, color = rgb(200, 210, 220) },
	Uncommon = { order = 2, color = rgb(108, 224, 118) },
	Rare = { order = 3, color = rgb(84, 168, 255) },
	Epic = { order = 4, color = rgb(190, 110, 255) },
	Legendary = { order = 5, color = rgb(255, 184, 46) },
	Mythic = { order = 6, color = rgb(255, 84, 112) },
	Secret = { order = 7, color = rgb(255, 255, 255) },
	Exclusive = { order = 8, color = rgb(255, 130, 220) },
}

Creatures.List = {
	{ id = "napling", name = "Napling", zone = 1, rarity = "Common", weight = 50, income = 1, color = rgb(150, 226, 150), accent = rgb(255, 255, 255), shape = "Ball", ears = "round" },
	{ id = "snoozle", name = "Snoozle", zone = 1, rarity = "Common", weight = 30, income = 2, color = rgb(255, 214, 120), accent = rgb(255, 244, 214), shape = "Block", ears = "cat", tail = true },
	{ id = "drowsheep", name = "Drowsheep", zone = 1, rarity = "Uncommon", weight = 15, income = 4, color = rgb(250, 250, 255), accent = rgb(70, 64, 84), shape = "Ball", fluff = true, ears = "round" },
	{ id = "yawnicorn", name = "Yawnicorn", zone = 1, rarity = "Rare", weight = 5, income = 10, color = rgb(255, 238, 250), accent = rgb(255, 140, 210), shape = "Block", horn = true, tail = true, ears = "cat" },

	{ id = "gumdozer", name = "Gumdozer", zone = 2, rarity = "Common", weight = 50, income = 6, color = rgb(255, 110, 150), accent = rgb(255, 220, 230), shape = "Ball", antenna = true },
	{ id = "marshmoo", name = "Marshmoo", zone = 2, rarity = "Uncommon", weight = 30, income = 12, color = rgb(255, 246, 240), accent = rgb(255, 170, 190), shape = "Block", horns = true, ears = "round" },
	{ id = "lollipup", name = "Lollipup", zone = 2, rarity = "Rare", weight = 15, income = 24, color = rgb(255, 150, 90), accent = rgb(110, 220, 255), shape = "Block", ears = "bunny", tail = true },
	{ id = "cocoabear", name = "Cocoabear", zone = 2, rarity = "Epic", weight = 5, income = 60, color = rgb(122, 74, 48), accent = rgb(255, 226, 190), shape = "Ball", ears = "round", crown = true },

	{ id = "frostnap", name = "Frostnap", zone = 3, rarity = "Uncommon", weight = 50, income = 35, color = rgb(160, 224, 255), accent = rgb(255, 255, 255), shape = "Block", spikes = true },
	{ id = "pingdoze", name = "Pingdoze", zone = 3, rarity = "Rare", weight = 30, income = 70, color = rgb(46, 60, 96), accent = rgb(255, 255, 255), shape = "Ball", wings = true },
	{ id = "snowbun", name = "Snowbun", zone = 3, rarity = "Epic", weight = 15, income = 140, color = rgb(255, 255, 255), accent = rgb(140, 200, 255), shape = "Ball", ears = "bunny", fluff = true },
	{ id = "snorfalo", name = "Snorfalo", zone = 3, rarity = "Legendary", weight = 5, income = 350, color = rgb(96, 140, 200), accent = rgb(240, 250, 255), shape = "Block", horns = true, fluff = true, tail = true },

	{ id = "embernap", name = "Embernap", zone = 4, rarity = "Rare", weight = 50, income = 200, color = rgb(255, 120, 50), accent = rgb(255, 220, 80), shape = "Ball", spikes = true, neon = true },
	{ id = "lavaloaf", name = "Lavaloaf", zone = 4, rarity = "Epic", weight = 30, income = 400, color = rgb(84, 50, 50), accent = rgb(255, 96, 30), shape = "Block", ears = "cat", neon = true },
	{ id = "magmunk", name = "Magmunk", zone = 4, rarity = "Epic", weight = 15, income = 800, color = rgb(190, 50, 40), accent = rgb(255, 170, 60), shape = "Block", tail = true, ears = "round", spikes = true },
	{ id = "drakodoze", name = "Drakodoze", zone = 4, rarity = "Legendary", weight = 5, income = 2000, color = rgb(150, 24, 44), accent = rgb(255, 180, 40), shape = "Block", wings = true, horns = true, tail = true },

	{ id = "gemster", name = "Gemster", zone = 5, rarity = "Epic", weight = 50, income = 1200, color = rgb(80, 230, 200), accent = rgb(230, 255, 250), shape = "Ball", ears = "round", neon = true },
	{ id = "prismoth", name = "Prismoth", zone = 5, rarity = "Legendary", weight = 30, income = 2400, color = rgb(170, 120, 255), accent = rgb(120, 255, 240), shape = "Ball", wings = true, antenna = true, neon = true },
	{ id = "shardfox", name = "Shardfox", zone = 5, rarity = "Legendary", weight = 15, income = 4800, color = rgb(90, 150, 255), accent = rgb(220, 240, 255), shape = "Block", ears = "cat", tail = true, spikes = true },
	{ id = "quartzilla", name = "Quartzilla", zone = 5, rarity = "Mythic", weight = 5, income = 12000, color = rgb(255, 130, 200), accent = rgb(255, 240, 250), shape = "Block", spikes = true, horns = true, tail = true, crown = true },

	{ id = "voidling", name = "Voidling", zone = 6, rarity = "Legendary", weight = 52, income = 7500, color = rgb(60, 30, 110), accent = rgb(214, 90, 255), shape = "Ball", antenna = true, neon = true },
	{ id = "nightmarrow", name = "Nightmarrow", zone = 6, rarity = "Mythic", weight = 32, income = 15000, color = rgb(24, 20, 40), accent = rgb(255, 50, 90), shape = "Block", horns = true, wings = true, neon = true },
	{ id = "moonwhale", name = "Moonwhale", zone = 6, rarity = "Mythic", weight = 14, income = 32000, color = rgb(74, 96, 190), accent = rgb(255, 246, 190), shape = "Ball", wings = true, halo = true, tail = true },
	{ id = "zzzeus", name = "ZZZeus", zone = 6, rarity = "Secret", weight = 2, income = 120000, color = rgb(255, 236, 160), accent = rgb(120, 220, 255), shape = "Block", crown = true, wings = true, halo = true, fluff = true, neon = true },

	-- Créature du pack Starter : non volable, rapporte autant que la meilleure créature du joueur
	{ id = "pillowton", name = "Sir Pillowton", zone = 0, rarity = "Exclusive", weight = 0, income = 25, color = rgb(255, 170, 225), accent = rgb(255, 250, 255), shape = "Block", crown = true, halo = true, ears = "cat" },
}

Creatures.ById = {}
Creatures.ByZone = {}
Creatures.Total = 0 -- créatures comptées dans l'index (hors exclusives)
for _, c in Creatures.List do
	assert(not Creatures.ById[c.id], "id de créature en double : " .. c.id)
	Creatures.ById[c.id] = c
	if c.zone > 0 then
		Creatures.Total += 1
		Creatures.ByZone[c.zone] = Creatures.ByZone[c.zone] or {}
		table.insert(Creatures.ByZone[c.zone], c)
	end
end

return Creatures
