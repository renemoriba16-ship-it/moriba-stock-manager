-- Estimation du rythme : un joueur moyen qui fait des allers-retours et investit en vitesse.
local E = require("./engine")
local Config, Eco = E.module("Config.luau"), E.module("Economy.luau")
local function hms(t) return string.format("%dh%02d", t // 3600, t % 3600 // 60) end
local t, seed = 0, 12345
local function rnd() seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 end
local d = { cash = 0, speed = 0, rebirths = 0, creatures = {}, index = {} }
local best = 0
while d.rebirths < 6 and t < 200 * 3600 do
	local sp = Eco.speed(d.speed)
	local zone = 1
	for z, info in Config.Zones do if sp >= info.minSpeed then zone = z end end
	if zone > best then best = zone; print(hms(t), "zone " .. zone .. " débloquée") end
	-- aller-retour + réveils du géant + collecte ; 25 % d'échec
	local trip = (130 + (zone - 0.5) * 150) * 2 / sp * 1.25 + 8
	d.cash += Eco.income(d, {}, 0) * trip
	t += trip
	if rnd() > 0.25 then
		local c = Eco.pickCreature(zone, rnd())
		d.index[c.id] = true
		local worst, wi
		for i = 1, Eco.slots(d, {}) do
			local e = d.creatures[tostring(i)]
			local v = if e then Eco.creatureIncome(e) else 0
			if not worst or v < worst then worst, wi = v, tostring(i) end
		end
		if c.income > worst then d.creatures[wi] = { id = c.id, mut = Eco.pickMutation(rnd()) } end
	end
	if d.cash >= Eco.rebirthCost(d.rebirths) then
		d.cash, d.speed = 0, 0
		d.rebirths += 1
		print(hms(t), "RENAISSANCE " .. d.rebirths, "revenu $" .. Eco.format(Eco.income(d, {}, 0)) .. "/s")
	end
	while d.speed < Config.MaxSpeedLevel and d.cash >= Eco.speedCost(d.speed) and Eco.speedCost(d.speed) < Eco.rebirthCost(d.rebirths) * 0.25 do
		d.cash -= Eco.speedCost(d.speed)
		d.speed += 1
	end
end
