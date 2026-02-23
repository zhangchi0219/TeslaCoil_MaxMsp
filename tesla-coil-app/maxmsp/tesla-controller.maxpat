{
	"patcher" : {
		"fileversion" : 1,
		"appversion" : {
			"major" : 8,
			"minor" : 6,
			"revision" : 0,
			"architecture" : "x64",
			"modernui" : 1
		},
		"classnamespace" : "dsp.gen",
		"rect" : [ 100.0, 100.0, 800.0, 600.0 ],
		"bglocked" : 0,
		"openinpresentation" : 0,
		"default_fontsize" : 12.0,
		"default_fontface" : 0,
		"default_fontname" : "Arial",
		"gridonopen" : 1,
		"gridsize" : [ 15.0, 15.0 ],
		"gridsnaponopen" : 1,
		"objectsnaponopen" : 1,
		"statusbarvisible" : 2,
		"toolbarvisible" : 1,
		"lefttoolbarpinned" : 0,
		"toptoolbarpinned" : 0,
		"righttoolbarpinned" : 0,
		"bottomtoolbarpinned" : 0,
		"toolbars_unpinned_last_save" : 0,
		"tallnewobj" : 0,
		"boxanimatetime" : 200,
		"enablehscroll" : 1,
		"enablevscroll" : 1,
		"devicewidth" : 0.0,
		"description" : "",
		"digest" : "",
		"tags" : "",
		"style" : "",
		"subpatcher_template" : "",
		"assistshowspatchername" : 0,
		"boxes" : [
			{
				"box" : {
					"id" : "obj-1",
					"maxclass" : "comment",
					"numinlets" : 1,
					"numoutlets" : 0,
					"patching_rect" : [ 20.0, 15.0, 400.0, 20.0 ],
					"text" : "Tesla Coil Controller — Max/MSP OSC Sender  (target: 127.0.0.1:8000)"
				}
			},
			{
				"box" : {
					"id" : "obj-2",
					"maxclass" : "comment",
					"numinlets" : 1,
					"numoutlets" : 0,
					"patching_rect" : [ 20.0, 35.0, 500.0, 20.0 ],
					"text" : "Play MIDI notes on [kslider] or connect an external MIDI source via [notein]"
				}
			},
			{
				"box" : {
					"id" : "obj-3",
					"maxclass" : "kslider",
					"numinlets" : 2,
					"numoutlets" : 2,
					"patching_rect" : [ 20.0, 65.0, 336.0, 53.0 ]
				}
			},
			{
				"box" : {
					"id" : "obj-4",
					"maxclass" : "notein",
					"numinlets" : 0,
					"numoutlets" : 3,
					"patching_rect" : [ 380.0, 65.0, 60.0, 22.0 ]
				}
			},
			{
				"box" : {
					"id" : "obj-5",
					"maxclass" : "comment",
					"numinlets" : 1,
					"numoutlets" : 0,
					"patching_rect" : [ 445.0, 65.0, 160.0, 20.0 ],
					"text" : "← or use external MIDI"
				}
			},
			{
				"box" : {
					"id" : "obj-route-vel",
					"maxclass" : "sel",
					"numinlets" : 1,
					"numoutlets" : 2,
					"patching_rect" : [ 20.0, 140.0, 40.0, 22.0 ],
					"text" : "sel 0"
				}
			},
			{
				"box" : {
					"id" : "obj-pack-on",
					"maxclass" : "pack",
					"numinlets" : 2,
					"numoutlets" : 1,
					"patching_rect" : [ 70.0, 140.0, 80.0, 22.0 ],
					"text" : "pack i i"
				}
			},
			{
				"box" : {
					"id" : "obj-prepend-on",
					"maxclass" : "prepend",
					"numinlets" : 1,
					"numoutlets" : 1,
					"patching_rect" : [ 70.0, 175.0, 120.0, 22.0 ],
					"text" : "prepend /note/on"
				}
			},
			{
				"box" : {
					"id" : "obj-pack-off",
					"maxclass" : "pack",
					"numinlets" : 1,
					"numoutlets" : 1,
					"patching_rect" : [ 20.0, 175.0, 60.0, 22.0 ],
					"text" : "pack i"
				}
			},
			{
				"box" : {
					"id" : "obj-prepend-off",
					"maxclass" : "prepend",
					"numinlets" : 1,
					"numoutlets" : 1,
					"patching_rect" : [ 20.0, 210.0, 120.0, 22.0 ],
					"text" : "prepend /note/off"
				}
			},
			{
				"box" : {
					"id" : "obj-udpsend",
					"maxclass" : "udpsend",
					"numinlets" : 1,
					"numoutlets" : 0,
					"patching_rect" : [ 20.0, 260.0, 160.0, 22.0 ],
					"text" : "udpsend 127.0.0.1 8000"
				}
			},
			{
				"box" : {
					"id" : "obj-comment-cc",
					"maxclass" : "comment",
					"numinlets" : 1,
					"numoutlets" : 0,
					"patching_rect" : [ 20.0, 310.0, 300.0, 20.0 ],
					"text" : "── CC / Control Change (mod wheel → arc intensity) ──"
				}
			},
			{
				"box" : {
					"id" : "obj-ctlin",
					"maxclass" : "ctlin",
					"numinlets" : 0,
					"numoutlets" : 3,
					"patching_rect" : [ 20.0, 335.0, 60.0, 22.0 ]
				}
			},
			{
				"box" : {
					"id" : "obj-pack-cc",
					"maxclass" : "pack",
					"numinlets" : 2,
					"numoutlets" : 1,
					"patching_rect" : [ 20.0, 365.0, 80.0, 22.0 ],
					"text" : "pack i i"
				}
			},
			{
				"box" : {
					"id" : "obj-prepend-cc",
					"maxclass" : "prepend",
					"numinlets" : 1,
					"numoutlets" : 1,
					"patching_rect" : [ 20.0, 395.0, 110.0, 22.0 ],
					"text" : "prepend /control"
				}
			},
			{
				"box" : {
					"id" : "obj-comment-mode",
					"maxclass" : "comment",
					"numinlets" : 1,
					"numoutlets" : 0,
					"patching_rect" : [ 200.0, 310.0, 300.0, 20.0 ],
					"text" : "── Mode Switch ──"
				}
			},
			{
				"box" : {
					"id" : "obj-umenu-mode",
					"maxclass" : "umenu",
					"numinlets" : 1,
					"numoutlets" : 3,
					"patching_rect" : [ 200.0, 335.0, 120.0, 22.0 ],
					"items" : [ "single", "chord", "arpeggio" ]
				}
			},
			{
				"box" : {
					"id" : "obj-prepend-mode",
					"maxclass" : "prepend",
					"numinlets" : 1,
					"numoutlets" : 1,
					"patching_rect" : [ 200.0, 365.0, 150.0, 22.0 ],
					"text" : "prepend /tesla/mode"
				}
			},
			{
				"box" : {
					"id" : "obj-udpsend2",
					"maxclass" : "udpsend",
					"numinlets" : 1,
					"numoutlets" : 0,
					"patching_rect" : [ 200.0, 395.0, 160.0, 22.0 ],
					"text" : "udpsend 127.0.0.1 8000"
				}
			},
			{
				"box" : {
					"id" : "obj-udpsend3",
					"maxclass" : "udpsend",
					"numinlets" : 1,
					"numoutlets" : 0,
					"patching_rect" : [ 20.0, 430.0, 160.0, 22.0 ],
					"text" : "udpsend 127.0.0.1 8000"
				}
			},
			{
				"box" : {
					"id" : "obj-comment-info",
					"maxclass" : "comment",
					"numinlets" : 1,
					"numoutlets" : 0,
					"patching_rect" : [ 20.0, 470.0, 560.0, 40.0 ],
					"text" : "HOW TO USE:\n1. Start Node.js server: npm run dev\n2. Open browser: http://localhost:3000\n3. Play notes on kslider or connect MIDI keyboard"
				}
			}
		],
		"lines" : [
			{
				"patchline" : {
					"source" : [ "obj-3", 1 ],
					"destination" : [ "obj-route-vel", 0 ]
				}
			},
			{
				"patchline" : {
					"source" : [ "obj-3", 0 ],
					"destination" : [ "obj-pack-on", 0 ]
				}
			},
			{
				"patchline" : {
					"source" : [ "obj-3", 1 ],
					"destination" : [ "obj-pack-on", 1 ]
				}
			},
			{
				"patchline" : {
					"source" : [ "obj-route-vel", 0 ],
					"destination" : [ "obj-pack-off", 0 ]
				}
			},
			{
				"patchline" : {
					"source" : [ "obj-pack-on", 0 ],
					"destination" : [ "obj-prepend-on", 0 ]
				}
			},
			{
				"patchline" : {
					"source" : [ "obj-pack-off", 0 ],
					"destination" : [ "obj-prepend-off", 0 ]
				}
			},
			{
				"patchline" : {
					"source" : [ "obj-prepend-on", 0 ],
					"destination" : [ "obj-udpsend", 0 ]
				}
			},
			{
				"patchline" : {
					"source" : [ "obj-prepend-off", 0 ],
					"destination" : [ "obj-udpsend", 0 ]
				}
			},
			{
				"patchline" : {
					"source" : [ "obj-4", 0 ],
					"destination" : [ "obj-pack-on", 0 ]
				}
			},
			{
				"patchline" : {
					"source" : [ "obj-4", 1 ],
					"destination" : [ "obj-pack-on", 1 ]
				}
			},
			{
				"patchline" : {
					"source" : [ "obj-4", 1 ],
					"destination" : [ "obj-route-vel", 0 ]
				}
			},
			{
				"patchline" : {
					"source" : [ "obj-ctlin", 1 ],
					"destination" : [ "obj-pack-cc", 0 ]
				}
			},
			{
				"patchline" : {
					"source" : [ "obj-ctlin", 0 ],
					"destination" : [ "obj-pack-cc", 1 ]
				}
			},
			{
				"patchline" : {
					"source" : [ "obj-pack-cc", 0 ],
					"destination" : [ "obj-prepend-cc", 0 ]
				}
			},
			{
				"patchline" : {
					"source" : [ "obj-prepend-cc", 0 ],
					"destination" : [ "obj-udpsend3", 0 ]
				}
			},
			{
				"patchline" : {
					"source" : [ "obj-umenu-mode", 2 ],
					"destination" : [ "obj-prepend-mode", 0 ]
				}
			},
			{
				"patchline" : {
					"source" : [ "obj-prepend-mode", 0 ],
					"destination" : [ "obj-udpsend2", 0 ]
				}
			}
		],
		"parameters" : {
			"obj-3" : [ "kslider", "kslider" ]
		},
		"dependency_cache" : [],
		"autosave" : 0
	}
}
