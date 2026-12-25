# measured motion facts, runs inside mage.py: floor contact, loop closure, size drift
if 'check' in ARGS:
    rig.data.pose_position = 'POSE'
    for n, act in ACT.items():
        rig.animation_data.action = act; F = int(act.frame_range[1]); lo = []; H = []; feet = []
        for f in range(F+1):
            sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get(); e = ob.evaluated_get(dg); m = e.to_mesh(); co = np.empty(len(m.vertices)*3, np.float32); m.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
            lo.append(co[:, 2].min()); H.append(np.ptp(co[:, 2])); feet.append([rig.pose.bones['foot'+S].head.x for S in 'LR'])
            if f == 0: first = co.copy()
            if f == F: gap = np.abs(co-first).max()
            e.to_mesh_clear()
        print(f'CHECK {n}: lowest z {min(lo):.3f}..{max(lo):.3f}  height {min(H):.2f}..{max(H):.2f}  loop gap {gap:.4f}  feet crossed {any(l < r for l, r in feet)}')
