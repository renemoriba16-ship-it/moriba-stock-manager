-- Tous les calculs d'argent, sans aucune dépendance au moteur (donc testables).
local Config = require(script.Parent.Config)
local Creatures = require(script.Parent.Creatures)

local Economy = {}

function Economy.speed(level)
	return Config.BaseSpeed + level
end

function Economy.speedCost(level)
	return math.floor(Config.SpeedCostBase * Config.SpeedCostGrowth ^ level)
end

function Economy.rebirthCost(rebirths)
	return math.floor(Config.RebirthBase * Config.RebirthGrowth ^ rebirths)
end

function Economy.slots(data, passes)
	local n = Config.StartSlots + data.rebirths
	if passes.ExtraSlots then
		n = math.min(n, Config.MaxSlots - Config.ExtraSlotsPass) + Config.ExtraSlotsPass
	end
	return math.min(n, Config.MaxSlots)
end

function Economy.creatureIncome(entry, all)
	local info = Creatures.ById[entry.id]
	if not info then
		return 0
	end
	local mult = if entry.mut and Config.Mutations[entry.mut] then Config.Mutations[entry.mut].mult else 1
	local income = info.income * mult
	if info.rarity == "Exclusive" and all then
		for _, other in all do
			local o = Creatures.ById[other.id]
			if o and o.rarity ~= "Exclusive" then
				income = math.max(income, Economy.creatureIncome(other))
			end
		end
	end
	return income
end

function Economy.indexCount(data)
	local n = 0
	for id in data.index do
		if Creatures.ById[id] and Creatures.ById[id].zone > 0 then
			n += 1
		end
	end
	return n
end

function Economy.multiplier(data, passes, friends)
	local m = 1 + Config.RebirthBonus * data.rebirths
	m *= 1 + Config.IndexBonus * Economy.indexCount(data)
	m *= 1 + Config.FriendBonus * math.min(friends or 0, Config.FriendMax)
	if passes.DoubleCash then
		m *= 2
	end
	if passes.VIP then
		m *= 1.2
	end
	return m
end

-- `away` : ensemble des emplacements dont la créature est en train d'être volée
function Economy.income(data, passes, friends, away)
	local total = 0
	for slot, entry in data.creatures do
		if not (away and away[slot]) then
			total += Economy.creatureIncome(entry, data.creatures)
		end
	end
	return total * Economy.multiplier(data, passes, friends)
end

function Economy.reward(def, income)
	return math.floor(math.max(def.minimum, income * 60 * def.minutes))
end

function Economy.sellPrice(entry, all)
	return math.floor(Economy.creatureIncome(entry, all) * 60 * Config.SellMinutes)
end

function Economy.pickCreature(zone, roll)
	local pool = Creatures.ByZone[zone]
	local total = 0
	for _, c in pool do
		total += c.weight
	end
	local x = roll * total
	for _, c in pool do
		x -= c.weight
		if x < 0 then
			return c
		end
	end
	return pool[#pool]
end

function Economy.pickMutation(roll, event)
	for _, name in Config.MutationOrder do
		local chance = Config.Mutations[name].chance
		if event and event.mutation == name then
			chance = event.chance
		end
		if roll < chance then
			return name
		end
		roll -= chance
	end
	return nil
end

local SUFFIX = { "", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No" }
function Economy.format(n)
	if n < 1000 then
		return tostring(math.floor(n))
	end
	local i = math.min(math.floor(math.log10(n) / 3 + 1e-9), #SUFFIX - 1)
	local v = n / 1000 ^ i
	local s = if v >= 100 then string.format("%d", math.floor(v)) else string.format("%.1f", math.floor(v * 10) / 10)
	return (string.gsub(s, "%.0$", "")) .. SUFFIX[i + 1]
end

return Economy
