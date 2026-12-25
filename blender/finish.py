# export and preview renders (runs inside mage.py and champ.py)
NAME = globals().get('NAME', 'mage'); PRE = '' if NAME == 'mage' else NAME+'_'
if 'lite' in ARGS:      # the copy used in the game: a third of the triangles, smaller pictures
    bpy.context.view_layer.objects.active = ob; md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = .34; bpy.ops.object.modifier_move_to_index(modifier='d', index=0); bpy.ops.object.modifier_apply(modifier='d')
    for im in bpy.data.images:
        if im.size[0] > 1024: im.scale(1024, 1024*im.size[1]//im.size[0])
    OUT_GLB = os.path.join(OUT, '..', 'game', NAME+'.glb')
else: OUT_GLB = OUT+'/'+NAME+'.glb'
if 'export' in ARGS:
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); rig.select_set(True)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='ACTIONS',
        export_vertex_color='MATERIAL', export_image_format='WEBP', export_image_quality=88, export_yup=True, export_skins=True, export_def_bones=False, export_optimize_animation_size=True)
    print('GLB', os.path.getsize(OUT_GLB)//1024, 'KB')
if 'render' in ARGS:
    rig.data.pose_position = 'REST' if 'rest' in ARGS or not rig.animation_data else 'POSE'
    sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x = 700; sc.render.resolution_y = 760; sc.view_settings.view_transform = 'AgX'
    bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.10, .11, .16, 1); bg.inputs[1].default_value = 1
    def light(loc, e, c, size):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = c; l.size = size; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector((0, 0, 1))-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    light((-2, -3.2, 3.4), 170, (1, .95, .92), 1.6); light((2.6, 1.8, 2.6), 220, (.35, .6, 1), 1.2); light((-2.6, 2, 2), 160, (.35, .5, 1), 1.2); light((2.5, -2.5, 1), 40, (.5, .7, 1), 2)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 70
    def shot(name, loc, at=(0, 0, 1.0)):
        cam.location = loc; cam.rotation_euler = (Vector(at)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{OUT}/{PRE}{name}.png'; bpy.ops.render.render(write_still=True)
    if 'anim' in ARGS:
        sc.render.resolution_x = 340; sc.render.resolution_y = 400; cam.data.lens = 62
        for n, fs in (('Run', (0, 3, 5, 8, 10, 13)), ('Cast', (0, 6, 11, 14, 17, 26)), ('Idle', (0, 22, 45))):
            rig.animation_data.action = ACT[n]
            for f in fs:
                sc.frame_set(f); shot(f'a_{n}_{f:02d}', (3.4, -3.8, 1.6), (0, 0, .95))
        rig.data.pose_position = 'REST'
        sc.render.resolution_x = 700; sc.render.resolution_y = 760; cam.data.lens = 70
    shot('front', (0, -5.0, 1.05)); shot('q', (2.9, -3.9, 1.5)); shot('back', (-2.2, 4.4, 1.7)); shot('game', (2.6, -3.4, 4.3), (0, 0, .95))
    shot('face', (0, -2.4, 1.40), (0, 0, 1.40)); shot('waist', (.5, -2.4, .9), (0, 0, .75))
