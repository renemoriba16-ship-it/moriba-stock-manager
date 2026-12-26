-- État partagé entre tous les services du serveur.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage.Shared
local Config = require(Shared.Config)
local Economy = require(Shared.Economy)

local Session = { byPlayer = {} }

local folder = Instance.new("Folder")
folder.Name = "Remotes"
local function remote(name)
	local r = Instance.new("RemoteEvent")
	r.Name = name
	r.Parent = folder
	return r
end
Session.Notify = remote("Notify") -- serveur -> client : (type, ...)
Session.State = remote("State") -- serveur -> client : état complet du joueur
Session.Action = remote("Action") -- client -> serveur : (nom, argument)
folder.Parent = ReplicatedStorage

function Session.get(player)
	return Session.byPlayer[player]
end

function Session.toast(player, key, ...)
	Session.Notify:FireClient(player, "toast", key, ...)
end

function Session.toastAll(key, ...)
	Session.Notify:FireAllClients("toast", key, ...)
end

function Session.root(player)
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart")
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if root and hum and hum.Health > 0 then
		return root, hum
	end
	return nil
end

function Session.away(s)
	local away = {}
	for slot in s.stolen do
		away[slot] = true
	end
	return away
end

function Session.income(s)
	return Economy.income(s.data, s.passes, s.friends, Session.away(s))
end

-- Revenu de référence pour les récompenses : ignore un vol en cours
function Session.fullIncome(s)
	return Economy.income(s.data, s.passes, s.friends)
end

function Session.addCash(s, amount)
	s.data.cash += amount
	s.data.earned += amount
	s.dirty = true
end

function Session.updateSpeed(s)
	local _, hum = Session.root(s.player)
	if hum then
		hum.WalkSpeed = Economy.speed(s.data.speed) * (if s.carrying then Config.CarrySlow else 1)
	end
end

function Session.teleport(player, cf)
	local s = Session.byPlayer[player]
	local root = Session.root(player)
	if s and root then
		s.lastPos = nil
		s.teleportedAt = os.clock()
		root.AssemblyLinearVelocity = Vector3.zero
		player.Character:PivotTo(cf)
	end
end

function Session.push(s)
	local d = s.data
	Session.State:FireClient(s.player, {
		cash = d.cash, pot = d.pot, speed = d.speed, rebirths = d.rebirths,
		income = Session.income(s), fullIncome = Session.fullIncome(s),
		slots = Economy.slots(d, s.passes), creatures = d.creatures, index = d.index,
		friends = s.friends, passes = s.passes, tut = d.tut, base = s.base.index,
		daily = { day = d.dailyStreak % #Config.Daily + 1, ready = os.time() // 86400 > d.dailyDay },
		carrying = s.carrying ~= nil,
	})
	s.dirty = false
end

function Session.tutorial(s, step)
	if s.data.tut == step then
		s.data.tut = step + 1
		s.dirty = true
		pcall(function()
			game:GetService("AnalyticsService"):LogOnboardingFunnelStepEvent(s.player, step + 2, ({ "Grab", "Deliver", "Collect", "BuySpeed" })[step + 1])
		end)
	end
end

return Session
