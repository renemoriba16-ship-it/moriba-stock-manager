-- Petits outils pour construire l'interface.
local TweenService = game:GetService("TweenService")

local UI = {}
UI.Font = Enum.Font.FredokaOne
UI.Colors = {
	panel = Color3.fromRGB(52, 42, 92),
	panel2 = Color3.fromRGB(74, 60, 128),
	green = Color3.fromRGB(76, 200, 96),
	yellow = Color3.fromRGB(255, 196, 48),
	pink = Color3.fromRGB(255, 104, 164),
	blue = Color3.fromRGB(76, 156, 255),
	purple = Color3.fromRGB(160, 100, 255),
	grey = Color3.fromRGB(110, 104, 134),
	red = Color3.fromRGB(244, 72, 84),
	white = Color3.new(1, 1, 1),
	ink = Color3.fromRGB(30, 22, 56),
}

function UI.new(class, props, children)
	local o = Instance.new(class)
	local parent
	for k, v in props do
		if k == "Parent" then
			parent = v
		else
			o[k] = v
		end
	end
	for _, c in children or {} do
		c.Parent = o
	end
	o.Parent = parent
	return o
end
local new = UI.new

function UI.corner(r)
	return new("UICorner", { CornerRadius = UDim.new(0, r or 14) })
end

function UI.stroke(t, color)
	return new("UIStroke", { Thickness = t or 3, Color = color or UI.Colors.ink, ApplyStrokeMode = Enum.ApplyStrokeMode.Border })
end

-- dégradé doux : donne du volume aux boutons et aux fenêtres
function UI.shine(o, dark)
	new("UIGradient", { Rotation = 90, Color = ColorSequence.new(UI.Colors.white, Color3.fromRGB(dark or 188, dark or 180, dark or 214)), Parent = o })
end

function UI.text(props)
	local o = new("TextLabel", {
		BackgroundTransparency = 1, Font = UI.Font, TextSize = 20, TextColor3 = UI.Colors.white, Text = "",
	})
	local stroke = new("UIStroke", { Thickness = 2, Color = UI.Colors.ink, Parent = o })
	for k, v in props do
		if k == "Stroke" then
			stroke.Thickness = v
		else
			o[k] = v
		end
	end
	return o
end

function UI.button(props, onClick)
	local o = new("TextButton", {
		AutoButtonColor = true, Font = UI.Font, TextSize = 20, TextColor3 = UI.Colors.white, Text = "",
		BackgroundColor3 = UI.Colors.green, BorderSizePixel = 0,
	}, { UI.corner(12), UI.stroke(3), new("UIStroke", { Thickness = 2, Color = UI.Colors.ink, ApplyStrokeMode = Enum.ApplyStrokeMode.Contextual }) })
	UI.shine(o)
	local scale = new("UIScale", { Parent = o })
	for k, v in props do
		o[k] = v
	end
	o.Activated:Connect(function()
		scale.Scale = 0.9
		TweenService:Create(scale, TweenInfo.new(0.25, Enum.EasingStyle.Back), { Scale = 1 }):Play()
		onClick()
	end)
	return o
end

-- Fenêtre centrée avec titre et croix
function UI.window(gui, title, color, onClose)
	local body = new("ScrollingFrame", {
		Name = "Body", BackgroundTransparency = 1, BorderSizePixel = 0, Position = UDim2.fromOffset(16, 66), Size = UDim2.new(1, -32, 1, -80),
		CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y, ScrollBarThickness = 8, ScrollingDirection = Enum.ScrollingDirection.Y,
	})
	local frame = new("Frame", {
		Name = title, Visible = false, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.52), Size = UDim2.fromOffset(620, 440),
		BackgroundColor3 = UI.Colors.panel, BorderSizePixel = 0, Parent = gui, ZIndex = 5,
	}, {
		UI.corner(22), UI.stroke(5),
		new("Frame", { Name = "Head", Size = UDim2.new(1, 0, 0, 54), BackgroundColor3 = color, BorderSizePixel = 0 }, {
			UI.corner(22),
			UI.text({ Text = title, TextSize = 30, Size = UDim2.fromScale(1, 1), Stroke = 3 }),
		}),
		body,
	})
	UI.shine(frame, 170)
	UI.shine(frame.Head)
	UI.button({ Name = "Close", Text = "X", TextSize = 24, BackgroundColor3 = UI.Colors.red, Size = UDim2.fromOffset(46, 46), Position = UDim2.new(1, -30, 0, -14), ZIndex = 6, Parent = frame }, onClose)
	return frame, body
end

function UI.pop(frame)
	local scale = frame:FindFirstChildOfClass("UIScale") or new("UIScale", { Parent = frame })
	scale.Scale = 0.7
	TweenService:Create(scale, TweenInfo.new(0.3, Enum.EasingStyle.Back), { Scale = 1 }):Play()
end

return UI
