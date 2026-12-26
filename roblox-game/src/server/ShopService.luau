-- Game passes, produits, codes, cadeau quotidien. Aucun achat aléatoire : tout est affiché et garanti.
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local Shared = game:GetService("ReplicatedStorage").Shared
local Config = require(Shared.Config)
local Economy = require(Shared.Economy)
local Session = require(script.Parent.Session)
local Data = require(script.Parent.DataService)
local CreatureService = require(script.Parent.CreatureService)
local Giant = require(script.Parent.GiantService)

local Shop = {}
local passByKey, productByKey, passById, productById = {}, {}, {}, {}
for _, p in Config.Passes do
	passByKey[p.key] = p
	if p.id ~= 0 then
		passById[p.id] = p
	end
end
for _, p in Config.Products do
	productByKey[p.key] = p
	if p.id ~= 0 then
		productById[p.id] = p
	end
end

function Shop.applyPass(s, key)
	if s.passes[key] then
		return
	end
	s.passes[key] = true
	s.dirty = true
	if key == "ExtraSlots" then
		CreatureService.refreshSlots(s)
	elseif key == "VIP" then
		s.player:SetAttribute("VIP", true)
		if s.onVip then
			s.onVip()
		end
	end
	CreatureService.tryStarter(s)
end

function Shop.loadPasses(s)
	for _, p in Config.Passes do
		if p.id ~= 0 then
			for attempt = 1, 3 do
				local ok, owns = pcall(function()
					return MarketplaceService:UserOwnsGamePassAsync(s.player.UserId, p.id)
				end)
				if ok then
					if owns and not s.closed then
						Shop.applyPass(s, p.key)
					end
					break
				end
				task.wait(attempt)
			end
		end
	end
end

function Shop.grantProduct(s, p)
	local name = s.player.DisplayName
	if p.key == "WakeGiant" then
		Giant.wake()
		Session.toastAll("wokeBy", name)
	elseif p.key == "SleepGiant" then
		Giant.sedate(Config.Giant.SleepPotion)
		Session.toastAll("sleepBy", name)
	else
		local amount = Economy.reward(p, Session.fullIncome(s))
		Session.addCash(s, amount)
		Session.toast(s.player, "collected", Economy.format(amount))
	end
end

function Shop.buy(s, key)
	local pass, product = passByKey[key], productByKey[key]
	local def = pass or product
	if not def or (pass and s.passes[key]) then
		return
	end
	if def.id == 0 then
		if not RunService:IsStudio() then
			return Session.toast(s.player, "soon")
		end
		-- mode test dans Studio : gratuit
		if pass then
			Shop.applyPass(s, key)
		else
			Shop.grantProduct(s, product)
		end
	elseif pass then
		MarketplaceService:PromptGamePassPurchase(s.player, def.id)
	else
		MarketplaceService:PromptProductPurchase(s.player, def.id)
	end
end

-- Chaque reçu n'est livré qu'une seule fois, et n'est validé qu'après sauvegarde.
function Shop.processReceipt(receipt)
	local NOT_YET = Enum.ProductPurchaseDecision.NotProcessedYet
	local player = Players:GetPlayerByUserId(receipt.PlayerId)
	local s = player and Session.get(player)
	local product = productById[receipt.ProductId]
	if not s or s.closed or not product then
		return NOT_YET
	end
	local id = tostring(receipt.PurchaseId)
	if not table.find(s.data.receipts, id) then
		table.insert(s.data.receipts, id)
		while #s.data.receipts > 60 do
			table.remove(s.data.receipts, 1)
		end
		Shop.grantProduct(s, product)
	end
	if Data.save(player.UserId, s.data) then
		return Enum.ProductPurchaseDecision.PurchaseGranted
	end
	return NOT_YET
end

function Shop.redeem(s, text)
	if type(text) ~= "string" or #text > 30 then
		return
	end
	local code = string.upper((string.gsub(text, "%s", "")))
	local reward = Config.Codes[code]
	if not reward then
		return Session.toast(s.player, "codeBad")
	end
	if s.data.codes[code] then
		return Session.toast(s.player, "codeUsed")
	end
	s.data.codes[code] = true
	local amount = Economy.reward(reward, Session.fullIncome(s))
	Session.addCash(s, amount)
	Session.toast(s.player, "codeOk", Economy.format(amount))
end

function Shop.daily(s)
	local today = os.time() // 86400
	local d = s.data
	if today <= d.dailyDay then
		return
	end
	-- un jour raté ne remet pas la série à zéro : on reprend simplement où on en était
	local day = d.dailyStreak % #Config.Daily + 1
	d.dailyDay = today
	d.dailyStreak += 1
	local amount = Economy.reward(Config.Daily[day], Session.fullIncome(s))
	Session.addCash(s, amount)
	Session.toast(s.player, "dailyOk", day, Economy.format(amount))
end

function Shop.init()
	MarketplaceService.ProcessReceipt = Shop.processReceipt
	MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player, id, bought)
		local s, p = Session.get(player), passById[id]
		if bought and s and p then
			Shop.applyPass(s, p.key)
			Session.toast(player, "thanks", "@" .. p.key)
		end
	end)
end

return Shop
