-- lune run tests/run.luau   (depuis roblox-game/)
local E = require("./engine")
local rbx = require("@lune/roblox")
local serde = require("@lune/serde")
local fs = require("@lune/fs")
local V = rbx.Vector3.new

local passed = 0
local function check(cond, label)
	if #E.errors > 0 then
		error("ERREUR SCRIPT pendant « " .. label .. " »\n" .. table.concat(E.errors, "\n"), 0)
	end
	if not cond then
		error("ÉCHEC : " .. label, 0)
	end
	passed += 1
	print("  ok  " .. label)
end
local function toasted(player, key, since)
	for i = since or 1, #E.sent do
		local m = E.sent[i]
		if m.to == player and m.remote == "Notify" and m.args[1] == "toast" and m.args[2] == key then
			return true
		end
	end
	return false
end

-- IDs fictifs pour tester les achats
local Config = E.module("Config.luau")
Config.Passes[1].id, Config.Passes[2].id, Config.Products[1].id, Config.Products[3].id = 11, 12, 21, 23

local Economy = E.module("Economy.luau")
local Creatures = E.module("Creatures.luau")
local Locale = E.module("Locale.luau")

print("Logique")
check(Economy.format(999) == "999" and Economy.format(1000) == "1K" and Economy.format(1550) == "1.5K" and Economy.format(2.5e6) == "2.5M" and Economy.format(123456) == "123K", "formatage des nombres")
check(#Creatures.List == 25 and Creatures.Total == 24, "24 créatures + 1 exclusive")
for _, z in { 1, 6 } do
	check(Economy.pickCreature(z, 0) and Economy.pickCreature(z, 0.999999).zone == z, "tirage zone " .. z)
end
for key, t in Locale.Table do
	local _, a = string.gsub(t[1], "%%[sd]", "")
	local _, b = string.gsub(t[2], "%%[sd]", "")
	assert(a == b, "traduction incohérente : " .. key)
end
for _, list in { Config.Passes, Config.Products } do
	for _, p in list do
		assert(Locale.has(p.key) and (p.minutes or Locale.has(p.key .. "D")), p.key)
	end
end
check(true, "traductions EN/FR cohérentes")

print("Partie")
E.run("Main.server.luau")
local alice = E.join(1, "Alice", true, "fr-fr")
E.run("Main.client.luau")
local screen = alice.PlayerGui.Game
E.step(8)
local Session = E.module("Session.luau")
local Map = E.module("MapBuilder.luau")
local Giant = E.module("GiantService.luau")
local Cre = E.module("CreatureService.luau")
local a = Session.get(alice)
check(a ~= nil and a.base ~= nil, "Alice a une base et sa sauvegarde")
local function pos(p) return p.Character.HumanoidRootPart.Position end
check((pos(alice) - a.base.spawn.Position).Magnitude < 6, "elle apparaît devant sa base")
check(#E.services.Workspace.Spawned:GetChildren() >= 18, "les créatures apparaissent")
check(alice.Backpack:FindFirstChild("Pillow") ~= nil, "elle a son oreiller")
local minY = math.huge
for _, p in E.services.Workspace.Spawned:GetChildren()[1]:GetDescendants() do
	if p:IsA("BasePart") then minY = math.min(minY, p.Position.Y - p.Size.Y / 2) end
end
check(math.abs(minY) < 0.05, "les créatures touchent le sol")

local function target(zone)
	for _, m in E.services.Workspace.Spawned:GetChildren() do
		if Map.zoneAt(m:GetPivot().Position) == zone then return m end
	end
	return nil
end
local function go(p, where, careful, t)
	E.walk(p, where, careful)
	E.step(t or 90, function() return not E.walking(p) end)
end
local function grabTrip(p, zone)
	local s = Session.get(p)
	for _ = 1, 12 do
		if s.carrying then break end
		local m = target(zone)
		if m then
			go(p, m:GetPivot().Position, true)
			if m.Parent then
				m.PrimaryPart.Grab.Triggered:Fire(p)
			end
		else
			E.step(2)
		end
	end
	return s.carrying ~= nil
end
local far = target(3)
E.step(0.1)
alice.Character:PivotTo(far:GetPivot())
far.PrimaryPart.Grab.Triggered:Fire(alice)
check(not a.carrying and toasted(alice, "needSpeed"), "zone 3 refusée sans la vitesse requise")
alice.Character:PivotTo(a.base.spawn)
E.step(1)

local t0 = E.now
check(grabTrip(alice, 1), "elle attrape une créature en zone 1")
check(a.data.tut == 1, "tutoriel : étape 1")
go(alice, a.base.cf.Position, true)
E.step(0.5)
local first = E.now - t0
check(not a.carrying and a.data.creatures["1"] ~= nil, string.format("déposée à la base (%.0f s après le départ)", first))
check(next(a.data.index) ~= nil and a.data.tut == 2, "ajoutée à l'index")
E.step(6)
go(alice, a.base.coin.Position)
E.step(1)
check(a.data.cash > 0 and a.data.tut == 3, "argent encaissé sur la dalle")

local Action = Session.Action
a.data.cash = 1000
Action:FireServer("speed")
check(a.data.speed == 1 and alice.Character.Humanoid.WalkSpeed == 21 and a.data.tut == 4, "vitesse achetée")
a.data.cash = 0
Action:FireServer("speed")
check(a.data.speed == 1 and a.data.cash == 0, "achat refusé sans argent")
Action:FireServer("nimporte", {})
Action:FireServer("buy", { 1 })
Action:FireServer("code", 42)
check(true, "requêtes invalides ignorées")

print("Le géant")
E.step(1)
local W = E.services.Workspace
local function waitState(st) return E.step(60, function() return W:GetAttribute("GiantState") == st end) end
check(grabTrip(alice, 1), "elle porte une créature dans la vallée")
Giant.wake()
waitState("Awake")
E.step(3.9)
check(a.carrying ~= nil and pos(alice).Z < 0, "immobile : le géant ne la voit pas")
waitState("Sleep")
Giant.wake()
waitState("Awake")
E.walk(alice, V(0, 3, -10), false)
E.step(2.5)
check(a.carrying == nil and pos(alice).Z > 0 and toasted(alice, "caughtGiant"), "en mouvement : attrapée et renvoyée à la base")
waitState("Sleep")

print("Vol")
local bob = E.join(2, "Bob")
E.step(2)
local b = Session.get(bob)
check(b.base ~= a.base, "Bob a sa propre base")
local function stealFrom(thief, victim, slot)
	thief.Character:PivotTo(victim.base.slots[tonumber(slot)].cf + V(0, 3, 0))
	local m = victim.displays[slot]
	if m then m.PrimaryPart.Steal.Triggered:Fire(thief) end
end
a.lockedUntil = 0
stealFrom(bob, a, "1")
check(not b.carrying and toasted(bob, "newbie"), "débutante protégée")
a.data.played = 10000
go(alice, a.base.lock.Position)
E.step(0.5)
check(a.lockedUntil > E.now, "base verrouillée")
stealFrom(bob, a, "1")
check(not b.carrying and toasted(bob, "baseLocked"), "vol impossible quand la base est verrouillée")
go(alice, a.base.spawn.Position)
E.step(61)
check(a.lockedUntil < E.now and a.base.model:GetAttribute("Locked") == false, "le verrou expire")
bob.Character:PivotTo(b.base.spawn)
E.step(3)
stealFrom(bob, a, "1")
check(b.carrying ~= nil and a.stolen["1"] == b, "Bob vole la créature")
alice.Character:PivotTo(bob.Character.HumanoidRootPart.CFrame * rbx.CFrame.new(0, 0, 3))
alice.Backpack.Pillow.Activated:Fire()
check(b.carrying == nil and a.displays["1"] ~= nil and next(a.stolen) == nil, "coup d'oreiller : la créature revient")
alice.Character:PivotTo(a.base.spawn)
E.step(3)
local stolenId = a.data.creatures["1"].id
stealFrom(bob, a, "1")
go(bob, b.base.cf.Position)
E.step(1)
check(a.data.creatures["1"] == nil and b.data.creatures["1"].id == stolenId, "vol réussi, sans duplication")
Cre.add(a, "moonwhale", "Golden")
E.step(1)
stealFrom(bob, a, "1")
check(b.carrying ~= nil, "Bob vole la Moonwhale dorée")
E.leave(alice)
E.step(1)
check(b.carrying == nil, "la victime quitte : le voleur perd la créature")
local saved = serde.decode("json", E.db.PlayerData_v1.u_1)
check(saved.data.creatures["1"].id == "moonwhale" and saved.lock == nil, "elle reste dans la sauvegarde d'Alice")

print("Sauvegarde")
E.epoch += 7200
alice = E.join(1, "Alice", true, "fr-fr")
E.step(3)
a = Session.get(alice)
check(a.data.creatures["1"].mut == "Golden" and a.data.speed == 1, "progression retrouvée")
check(a.data.pot > 1000 and toasted(alice, "offline"), "gains hors ligne")
E.db.PlayerData_v1.u_9 = serde.encode("json", { lock = { job = "autre", time = math.floor(E.epoch + E.now) }, data = { cash = 777 } })
local carl = E.join(9, "Carl")
E.step(60)
check(carl.Parent == nil and serde.decode("json", E.db.PlayerData_v1.u_9).data.cash == 777, "session déjà ouverte ailleurs : refus sans écraser")
E.dbDown = true
local dan = E.join(10, "Dan")
E.step(60)
check(dan.Parent == nil and E.db.PlayerData_v1.u_10 == nil, "DataStore en panne : le joueur est renvoyé, rien n'est perdu")
E.dbDown = false

print("Achats")
local MPS = E.services.MarketplaceService
local receipt = { PlayerId = 1, ProductId = 23, PurchaseId = "r1" }
local out
local function process(r)
	out = nil
	E.task.spawn(function() out = MPS.ProcessReceipt(r) end)
	E.step(15, function() return out ~= nil end)
	return tostring(out)
end
local before = a.data.cash
E.dbDown = true
check(string.find(process(receipt), "NotProcessedYet") ~= nil, "sauvegarde impossible : reçu non validé")
E.dbDown = false
local mid = a.data.cash
check(mid > before, "produit livré")
check(string.find(process(receipt), "PurchaseGranted") ~= nil and a.data.cash == mid, "reçu rejoué : validé, livré une seule fois")
check(string.find(process({ PlayerId = 999, ProductId = 23, PurchaseId = "r2" }), "NotProcessedYet") ~= nil, "joueur absent : reçu en attente")
process({ PlayerId = 1, ProductId = 21, PurchaseId = "r3" })
E.step(0.3)
check(W:GetAttribute("GiantState") ~= "Sleep", "produit « Réveiller le géant »")
E.step(1)
Action:FireServer("buy", "DoubleCash")
check(#E.prompts == 1 and E.prompts[1][3] == 12, "fenêtre d'achat du pass ouverte")
local inc = Session.income(a)
MPS.PromptGamePassPurchaseFinished:Fire(alice, 12, true)
check(math.abs(Session.income(a) / inc - 2) < 1e-6, "pass Argent x2 actif immédiatement")
MPS.PromptGamePassPurchaseFinished:Fire(alice, 11, true)
check(a.data.creatures["2"].id == "pillowton" and Economy.creatureIncome(a.data.creatures["2"], a.data.creatures) == 64000, "pack Starter : Sir Pillowton suit la meilleure créature")
Action:FireServer("buy", "VIP")
check(not a.passes.VIP and toasted(alice, "soon"), "ID non configuré : « Bientôt », rien de gratuit en ligne")
local cash = a.data.cash
Action:FireServer("code", " release ")
check(a.data.cash > cash, "code cadeau")
cash = a.data.cash
Action:FireServer("code", "RELEASE")
check(a.data.cash == cash, "code utilisable une seule fois")
E.step(1.2)
Action:FireServer("daily")
Action:FireServer("daily")
check(a.data.dailyStreak == 1, "cadeau quotidien une fois par jour")

print("Progression")
a.data.cash = 1e6
Action:FireServer("rebirth")
check(a.data.rebirths == 1 and a.data.speed == 0 and a.data.creatures["1"] ~= nil, "renaissance : créatures conservées")
for i = 1, 20 do Cre.add(a, Creatures.List[i].id) end
check(Cre.freeSlot(a) == nil and Economy.slots(a.data, a.passes) == 7, "base pleine à 7 places")
Cre.sell(a, "3")
check(a.data.creatures["3"] == nil, "vente")
check(E.step(Config.EventEvery + Config.EventDuration, function() return W:GetAttribute("Event") ~= nil end), "un événement démarre")
E.step(300)
check(true, "5 minutes de jeu sans erreur")

-- instantané pour l'aperçu visuel (build/preview)
local function dump(root)
	local parts = {}
	for _, d in root:GetDescendants() do
		if d:IsA("BasePart") and d.Transparency < 1 then
			local shape = "Block"
			pcall(function() shape = d.Shape.Name end)
			table.insert(parts, { n = d.Name, s = { d.Size.X, d.Size.Y, d.Size.Z }, m = { d.CFrame:GetComponents() }, c = { d.Color.R, d.Color.G, d.Color.B }, t = d.Transparency, mat = d.Material.Name, shape = shape })
		end
	end
	return parts
end
local function dumpGui(o)
	local node = { class = o.ClassName, name = o.Name, kids = {} }
	local function u2(v) return { v.X.Scale, v.X.Offset, v.Y.Scale, v.Y.Offset } end
	for _, k in { "Text", "TextSize", "Visible", "BackgroundTransparency", "ZIndex", "LayoutOrder", "Thickness", "Transparency", "Scale", "TextWrapped", "PlaceholderText" } do
		local ok, v = pcall(function() return o[k] end)
		if ok and type(v) ~= "table" and type(v) ~= "userdata" then node[k] = v end
	end
	for _, k in { "Position", "Size", "CellSize", "CellPadding" } do
		local ok, v = pcall(function() return u2(o[k]) end)
		if ok then node[k] = v end
	end
	for _, k in { "BackgroundColor3", "TextColor3", "Color" } do
		local ok, v = pcall(function() return { o[k].R, o[k].G, o[k].B } end)
		if ok then node[k] = v end
	end
	pcall(function() node.anchor = { o.AnchorPoint.X, o.AnchorPoint.Y } end)
	pcall(function() node.align = o.TextXAlignment.Name end)
	pcall(function() node.valign = o.TextYAlignment.Name end)
	pcall(function() node.corner = o.CornerRadius.Offset end)
	pcall(function() node.fill = o.FillDirection.Name end)
	pcall(function() node.pad = o.Padding.Offset end)
	if o.ClassName == "ViewportFrame" then
		return node
	end
	for _, c in o:GetChildren() do table.insert(node.kids, dumpGui(c)) end
	return node
end
local dir = "build/preview"
if not fs.isDir(dir) then fs.writeDir(dir) end
a.data.cash, a.data.speed = 48200, 26
a.dirty = true
E.step(1)
local function texts(root)
	local out = {}
	for _, d in root:GetDescendants() do
		if d:IsA("TextLabel") or d:IsA("TextButton") then table.insert(out, d.Text) end
	end
	return table.concat(out, "|")
end
for name, expected in { shop = { "Boutique", "Reçois $" }, index = { "Index", "24 trouvées" }, rebirth = { "Renaître", "RENAÎTRE — $" }, gifts = { "Cadeaux", "Cadeau du jour" } } do
	screen.Menu[name].Activated:Fire()
	E.step(0.4)
	local frame = screen[expected[1]]
	check(frame.Visible and string.find(texts(frame), expected[2], 1, true) ~= nil, "fenêtre « " .. name .. " » ouverte et remplie")
	frame.Close.Activated:Fire()
	E.step(0.4)
	check(not frame.Visible, "fenêtre « " .. name .. " » fermée")
end
fs.writeFile(dir .. "/world.json", serde.encode("json", dump(W)))
fs.writeFile(dir .. "/gui.json", serde.encode("json", dumpGui(screen)))

E.shutdown()
check(serde.decode("json", E.db.PlayerData_v1.u_1).lock == nil and serde.decode("json", E.db.PlayerData_v1.u_2).lock == nil, "arrêt du serveur : tout est sauvegardé")
print(`\n{passed} vérifications réussies`)
