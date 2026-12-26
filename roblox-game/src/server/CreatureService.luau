-- Apparition, portage, dépôt, vol et vente des créatures.
local Shared = game:GetService("ReplicatedStorage").Shared
local Config = require(Shared.Config)
local Creatures = require(Shared.Creatures)
local Economy = require(Shared.Economy)
local Builder = require(Shared.CreatureBuilder)
local Map = require(script.Parent.MapBuilder)
local Session = require(script.Parent.Session)

local Service = {}
local rng = Random.new()
local spawned = {} -- [model] = { id, mut, zone, spot, expires }
local spots = {}
local hooks = {}

function Service.init(h)
	hooks = h -- { addNoise = fn(n), event = fn() -> événement en cours }
	for z in Config.Zones do
		spots[z] = {}
	end
end

local function prompt(parent, name, keyCode, hold, distance)
	local p = Instance.new("ProximityPrompt")
	p.Name = name
	p.ActionText = name
	p.ObjectText = ""
	p.KeyboardKeyCode = keyCode
	p.HoldDuration = hold
	p.MaxActivationDistance = distance
	p.RequiresLineOfSight = false
	p.Exclusivity = Enum.ProximityPromptExclusivity.OnePerButton
	p.Parent = parent
	return p
end

local function makeModel(id, mut, all)
	local model = Builder.build(id, mut)
	-- ScaleTo agrandit autour du pivot (2.5 studs de haut) : on repose les pieds sur y = 0
	local scale = Builder.scale(Creatures.ById[id])
	model:ScaleTo(scale)
	model:PivotTo(CFrame.new(0, 2.5 * scale, 0))
	Builder.label(model, id, mut, Economy.format(Economy.creatureIncome({ id = id, mut = mut }, all)))
	model:SetAttribute("Id", id)
	return model
end

-- ---------- APPARITIONS ----------
local function removeSpawn(model)
	local info = spawned[model]
	if info then
		spots[info.zone][info.spot] = nil
		spawned[model] = nil
		model:Destroy()
	end
end

local function spawnIn(zone)
	local free = {}
	for i = 1, Config.SpawnsPerZone do
		if not spots[zone][i] then
			table.insert(free, i)
		end
	end
	if #free == 0 then
		return
	end
	local spot = free[rng:NextInteger(1, #free)]
	local info = Economy.pickCreature(zone, rng:NextNumber())
	local mut = Economy.pickMutation(rng:NextNumber(), hooks.event())
	local L = Config.ZoneLength
	local x = (if spot % 2 == 0 then 1 else -1) * rng:NextNumber(6, 32)
	local z = -(zone - 1) * L - 14 - (spot - 0.5) * (L - 24) / Config.SpawnsPerZone
	local model = makeModel(info.id, mut)
	model:PivotTo(CFrame.new(x, model:GetPivot().Y, z) * CFrame.Angles(0, math.rad(180), 0))
	local p = prompt(model.PrimaryPart, "Grab", Enum.KeyCode.E, 0.6, 11)
	p.Triggered:Connect(function(player)
		Service.grab(player, model)
	end)
	spots[zone][spot] = model
	spawned[model] = { id = info.id, mut = mut, zone = zone, spot = spot, expires = os.clock() + rng:NextNumber(Config.CreatureLife[1], Config.CreatureLife[2]) }
	model.Parent = workspace.Spawned
	if Creatures.Rarities[info.rarity].order >= 6 or mut == "Rainbow" then
		Session.toastAll("rare", mut or info.rarity, info.name, Config.Zones[zone].name)
	end
	return model
end
Service.spawnIn = spawnIn

function Service.spawnStep()
	local now = os.clock()
	for model, info in table.clone(spawned) do
		if now > info.expires then
			removeSpawn(model)
		end
	end
	for zone in Config.Zones do
		spawnIn(zone)
	end
end

-- ---------- EMPLACEMENTS ----------
local function freeSlot(s)
	for i = 1, Economy.slots(s.data, s.passes) do
		if not s.data.creatures[tostring(i)] then
			return tostring(i)
		end
	end
	return nil
end
Service.freeSlot = freeSlot

function Service.refreshSlots(s)
	local count = Economy.slots(s.data, s.passes)
	for i, slot in s.base.slots do
		slot.pad.Transparency = if i <= count then 0.2 else 0.85
	end
end

local function display(s, slot)
	local entry = s.data.creatures[slot]
	local model = makeModel(entry.id, entry.mut, s.data.creatures)
	local cf = s.base.slots[tonumber(slot)].cf
	model:PivotTo(cf * CFrame.new(0, model:GetPivot().Y, 0))
	model:SetAttribute("OwnerId", s.player.UserId)
	if Creatures.ById[entry.id].rarity ~= "Exclusive" then
		local sell = prompt(model.PrimaryPart, "Sell", Enum.KeyCode.F, 1, 8)
		sell.Triggered:Connect(function(player)
			if player == s.player then
				Service.sell(s, slot)
			end
		end)
		local steal = prompt(model.PrimaryPart, "Steal", Enum.KeyCode.E, Config.StealHold, 8)
		steal.Triggered:Connect(function(player)
			Service.steal(player, s, slot)
		end)
	end
	s.displays[slot] = model
	model.Parent = workspace.Displayed
end

local function undisplay(s, slot)
	if s.displays[slot] then
		s.displays[slot]:Destroy()
		s.displays[slot] = nil
	end
end

function Service.showAll(s)
	Service.refreshSlots(s)
	for slot in s.data.creatures do
		undisplay(s, slot)
		display(s, slot)
	end
end

function Service.add(s, id, mut)
	local slot = freeSlot(s)
	if not slot then
		return false
	end
	s.data.creatures[slot] = { id = id, mut = mut }
	display(s, slot)
	-- l'étiquette de Sir Pillowton dépend de la meilleure créature
	for other, entry in s.data.creatures do
		if other ~= slot and Creatures.ById[entry.id].rarity == "Exclusive" then
			undisplay(s, other)
			display(s, other)
		end
	end
	if not s.data.index[id] and Creatures.ById[id].zone > 0 then
		s.data.index[id] = true
		Session.Notify:FireClient(s.player, "discover", id, mut)
	end
	s.dirty = true
	return true
end

function Service.tryStarter(s)
	if s.passes.Starter and not s.data.starterGiven then
		if Service.add(s, "pillowton") then
			s.data.starterGiven = true
			Session.addCash(s, 5000)
		else
			Session.toast(s.player, "starterWait")
		end
	end
end

function Service.sell(s, slot)
	local entry = s.data.creatures[slot]
	if not entry or s.stolen[slot] or Creatures.ById[entry.id].rarity == "Exclusive" then
		return
	end
	local price = Economy.sellPrice(entry, s.data.creatures)
	s.data.creatures[slot] = nil
	undisplay(s, slot)
	Session.addCash(s, price)
	Session.toast(s.player, "sold", Creatures.ById[entry.id].name, Economy.format(price))
	Service.tryStarter(s)
end

-- ---------- PORTAGE ----------
local function carry(s, id, mut, victim, slot)
	local root = Session.root(s.player)
	local model = makeModel(id, mut)
	model:PivotTo(root.CFrame * CFrame.new(0, 3.2 + model:GetPivot().Y, 0))
	for _, p in model:GetDescendants() do
		if p:IsA("BasePart") then
			p.Massless = true
			local w = Instance.new("WeldConstraint")
			w.Part0 = root
			w.Part1 = p
			w.Parent = p
			p.Anchored = false
		end
	end
	model.Parent = workspace.Carried
	s.carrying = { id = id, mut = mut, model = model, victim = victim, slot = slot }
	s.lastPos = nil
	s.dirty = true
	Session.updateSpeed(s)
end

function Service.grab(player, model)
	local s, info = Session.get(player), spawned[model]
	local root = Session.root(player)
	if not s or not info or not root or (root.Position - model:GetPivot().Position).Magnitude > 22 then
		return
	end
	if s.carrying then
		return Session.toast(player, "alreadyCarrying")
	end
	if not freeSlot(s) then
		return Session.toast(player, "baseFull")
	end
	local zone = Config.Zones[info.zone]
	if Economy.speed(s.data.speed) < zone.minSpeed then
		return Session.toast(player, "needSpeed", zone.minSpeed)
	end
	removeSpawn(model)
	carry(s, info.id, info.mut)
	hooks.addNoise(zone.noise)
	Session.tutorial(s, 0)
end

-- Lâche ce que porte le joueur ; une créature volée retourne chez son propriétaire.
function Service.drop(s)
	local c = s.carrying
	if not c then
		return nil
	end
	s.carrying = nil
	c.model:Destroy()
	if c.victim and c.victim.stolen[c.slot] == s then
		c.victim.stolen[c.slot] = nil
		if not c.victim.closed then
			display(c.victim, c.slot)
			Session.toast(c.victim.player, "returned", Creatures.ById[c.id].name)
			c.victim.dirty = true
		end
	end
	s.dirty = true
	Session.updateSpeed(s)
	return Creatures.ById[c.id].name
end

function Service.steal(player, victim, slot)
	local s = Session.get(player)
	local entry = victim.data.creatures[slot]
	local root = Session.root(player)
	if not s or s == victim or not entry or victim.stolen[slot] or victim.closed or not root then
		return
	end
	if Creatures.ById[entry.id].rarity == "Exclusive" then
		return Session.toast(player, "protected")
	end
	if (root.Position - victim.base.slots[tonumber(slot)].cf.Position).Magnitude > 20 then
		return
	end
	if s.carrying then
		return Session.toast(player, "alreadyCarrying")
	end
	if victim.lockedUntil > os.clock() then
		return Session.toast(player, "baseLocked")
	end
	if victim.data.played < Config.NewbieProtection and victim.data.rebirths == 0 then
		return Session.toast(player, "newbie")
	end
	if not freeSlot(s) then
		return Session.toast(player, "baseFull")
	end
	victim.stolen[slot] = s
	undisplay(victim, slot)
	carry(s, entry.id, entry.mut, victim, slot)
	victim.dirty = true
	Session.toast(player, "stealing")
	Session.toast(victim.player, "alarm", player.DisplayName, Creatures.ById[entry.id].name)
	Session.Notify:FireClient(victim.player, "alarm")
end

function Service.deposit(s)
	local c = s.carrying
	if not c or not freeSlot(s) then
		return
	end
	s.carrying = nil
	c.model:Destroy()
	local name = Creatures.ById[c.id].name
	if c.victim then
		if c.victim.closed or c.victim.stolen[c.slot] ~= s then
			Session.updateSpeed(s)
			return
		end
		c.victim.stolen[c.slot] = nil
		c.victim.data.creatures[c.slot] = nil
		c.victim.dirty = true
		Session.toast(c.victim.player, "stolenFrom", s.player.DisplayName, name)
	end
	Service.add(s, c.id, c.mut)
	Session.updateSpeed(s)
	Session.toast(s.player, "placed", name, Economy.format(Economy.creatureIncome(c) * Economy.multiplier(s.data, s.passes, s.friends)))
	Session.Notify:FireClient(s.player, "sound", "place")
	Session.tutorial(s, 1)
	return c.victim
end

-- Appelé AVANT la sauvegarde finale d'un joueur qui part.
function Service.cleanup(s)
	s.closed = true
	Service.drop(s)
	for slot, thief in table.clone(s.stolen) do
		if thief.carrying and thief.carrying.victim == s then
			thief.carrying.model:Destroy()
			thief.carrying = nil
			thief.dirty = true
			Session.updateSpeed(thief)
		end
		s.stolen[slot] = nil
	end
	for slot in table.clone(s.displays) do
		undisplay(s, slot)
	end
end

return Service
