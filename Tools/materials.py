import unreal as u
tools = u.AssetToolsHelpers.get_asset_tools()
edit = u.MaterialEditingLibrary
assets = u.EditorAssetLibrary
folder = '/Game/Aetheria'
assets.make_directory(folder)

def node(kind, **values):
    global index
    index += 1
    n = edit.create_material_expression(mat, getattr(u,'MaterialExpression'+kind), -450-(index%4)*320, (index//4)*280)
    for key, value in values.items():
        n.set_editor_property(key, value)
    return n

def output(n, name, channel=''):
    assert edit.connect_material_property(n, channel, getattr(u.MaterialProperty,'MP_'+name)), name

def param(name, default):
    return node('ScalarParameter',parameter_name=name, default_value=default)

def shader(code, size, **inputs):
    args=[]
    for key in inputs:
        a=u.CustomInput()
        a.set_editor_property('input_name',key)
        args.append(a)
    expr=node('Custom',code=code,output_type=getattr(u.CustomMaterialOutputType,'CMOT_FLOAT'+str(size)),inputs=args)
    for key,source in inputs.items():
        assert edit.connect_material_expressions(source,'',expr,key),key
    return expr

noise="""
float3 q = P * .01;
float3 v = floor(q);
float3 f = frac(q);
f = f*f*(3-2*f);
float h = dot(v,float3(1,157,113));
float4 a = frac(sin(h + float4(0,1,157,158))*43758.5453);
float4 b = frac(sin(h + float4(113,114,270,271))*43758.5453);
float4 l = lerp(a,b,f.z);
float n = lerp(lerp(l.x,l.y,f.x),lerp(l.z,l.w,f.x),f.y);
"""
for name in ['Land','Stone','Leaves','Ocean','Falls','Glow','Mist','Wing','Sky','Precipitation','Surf']:
    path=folder+'/M_'+name
    mat=assets.load_asset(path) if assets.does_asset_exist(path) else tools.create_asset('M_'+name,folder,u.Material,u.MaterialFactoryNew())
    edit.delete_all_material_expressions(mat)
    index=0
    mat.set_editor_property('two_sided',True)
    p=node('WorldPosition')
    c=node('VertexColor')
    t=node('Time')
    wet=param('Wet',0)
    snow=param('Snow',0)
    wind=param('Wind',1)
    if name in ['Land','Stone','Leaves','Wing']:
        extra = ''
        if name=='Stone':
            extra="""
float2 block=float2((q.x+q.y)*1.08 + floor(q.z*2.2)*.5,q.z*2.2);
float2 edges=abs(frac(block)-.5);
float seam=smoothstep(.462,.499,max(edges.x,edges.y));
col*=1-.32*seam*(1-smoothstep(8,40,length(ddx(P))+length(ddy(P))));
"""
        textures={}
        if name in ['Land','Stone']:
            surfaces={'Mason':'stone_wall_02'} if name=='Stone' else {'Rock':'rock_face_03','Sand':'coast_sand_rocks_02','Grass':'aerial_grass_rock'}
            projection="""
float3 norm=abs(N);
float2 uv = norm.z>.61 ? P.xy : (norm.x>norm.y ? P.yz : P.xz);
uv*=float2(.0025,-.0025);
"""
            if name=='Land':
                projection+="""
float beach=(P.z<560 && C.r>C.g*1.12 && C.g>.31) ? 1:0;
float foliage=C.g>C.r*1.08 ? 1:0;
uv*=beach>.5 ? 1.05 : (foliage>.5?.37:.42);
"""
            def maps(kind):
                sources={}
                for variable,base in surfaces.items():
                    tex=assets.load_asset(folder+'/'+base+'_'+kind)
                    assert tex,base
                    sources[variable]=node('TextureObject',texture=tex,sampler_type=getattr(u.MaterialSamplerType,'SAMPLERTYPE_'+('NORMAL' if kind.startswith('nor') else 'MASKS' if kind.startswith('rough') else 'COLOR')))
                return sources
            def sample():
                samples=[f'Texture2DSample({k},{k}Sampler,uv).rgb' for k in surfaces]
                if len(samples)==1: return samples[0]
                return f'lerp(lerp({samples[0]},{samples[1]},beach),{samples[2]},foliage)'
            textures=maps('diff_4k')
            extra=projection+'float3 texel='+sample()+'; col*=.41+1.67*pow(abs(texel),.65);'
            output(shader(projection+'float2 xy=('+sample()+').rg*2-1; return normalize(float3(xy*.64,1));',3,P=p,N=node('VertexNormalWS'),C=c,**maps('nor_dx_2k')),'NORMAL')
            output(shader(projection+'return clamp(('+sample()+').r*.56+.31-Wetness*.48,.09,1);',1,P=p,N=node('VertexNormalWS'),C=c,Wetness=wet,**maps('rough_2k')),'ROUGHNESS')
        output(shader(noise+"""
float grain=frac(52.982*frac(dot(floor(P.xy+P.z*.71),float2(.06711,.005837))));
float3 col=C.rgb*(.68+.58*n+.17*grain+.08*sin(q.z*5+n*6+q.x*.4));
"""+extra+"""
return lerp(col*(1-.32*Wetness),float3(.82,.89,.96),SnowCover*saturate(N.z*2-.48));
""",3,P=p,C=c,Wetness=wet,SnowCover=snow,N=node('VertexNormalWS'),**textures),'BASE_COLOR')
        if not textures: output(shader('return .83-Wetness*.61;',1,Wetness=wet),'ROUGHNESS')
        if name=='Leaves':
            output(shader('return C*.085;',3,C=c),'EMISSIVE_COLOR')
            output(shader('return float3(12*cos(T*.09),13*sin(T*.09),3)*W*sin(T*1.6+P.x*.006+P.y*.003)*saturate(P.z*.001);',3,P=p,T=t,W=wind),'WORLD_POSITION_OFFSET')
        if name=='Wing':
            output(shader('return float3(0,0,abs(P.y-Origin.y)*.42*sin(T*2.6+Origin.x*.001));',3,P=p,T=t,Origin=node('ObjectPositionWS')),'WORLD_POSITION_OFFSET')
        if name=='Land':
            output(shader("""
float u=P.x*.046+T*1.8;
float v=P.y*.052-T*1.3;
float c=pow(saturate(.5+.24*sin(u+sin(v))+.26*cos(v+sin(u))),8);
return float3(.14,.53,.42)*c*saturate(-P.z*.002);
""",3,P=p,T=t),'EMISSIVE_COLOR')
    elif name=='Ocean':
        mat.set_editor_property('blend_mode',u.BlendMode.BLEND_TRANSLUCENT)
        mat.set_editor_property('translucency_lighting_mode',u.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
        waves="""
float2 q=P.xy*.01;
float w=sin(q.x*1.3+q.y*.61+T*2.5)+.48*sin(q.x*2.95-q.y*1.87+T*3.28)+.21*sin(q.y*5+q.x*4.31+T*4.8);
"""
        output(shader(waves+'return float3(H*6*cos(q.x*1.3+q.y*.61+T*2.5),H*4*cos(q.y*1.87-q.x*2.95-T*3.28),w*H*13);',3,P=p,T=t,H=param('Wave',1)),'WORLD_POSITION_OFFSET')
        depth=node('DepthFade',fade_distance_default=1400.0)
        output(shader(waves+"""
float foam=(1-smoothstep(.005,.055,D))*smoothstep(-.6,.31,w+.25*sin(q.y*9+T));
return lerp(lerp(float3(.016,.54,.45),float3(.002,.087,.128),D),float3(.82,.95,1),foam);
""",3,P=p,T=t,D=depth),'BASE_COLOR')
        output(shader(waves+'return float3(.00,.091,.072)*saturate(1.22-D)+.28*(1-smoothstep(.02,.10,D))*saturate(w+.1);',3,P=p,T=t,D=depth),'EMISSIVE_COLOR')
        output(shader(waves+'return saturate(.25+D*1.8+max(0,w-.52)*.48);',1,D=depth,P=p,T=t),'OPACITY')
        output(shader(waves+"""return normalize(float3(.14*cos(q.x*1.3+q.y*.61+T*2.5)+.095*sin(q.x*8+T*3+sin(q.y*5)),.11*sin(q.y*3+q.x*2+T)+.07*cos(q.y*9+T*2+sin(q.x*4)),1));""",3,P=p,T=t),'NORMAL')
        output(param('Rough',.14),'ROUGHNESS')
    elif name=='Precipitation':
        mat.set_editor_property('shading_model',u.MaterialShadingModel.MSM_UNLIT)
        mat.set_editor_property('blend_mode',u.BlendMode.BLEND_TRANSLUCENT)
        flake=param('Flake',0)
        amount=param('Amount',1)
        output(shader("""
float phase=frac(C.r+T*lerp(.97,.113,Ice));
float offset=(phase-C.r)*1700;
float swirl=sin(5*T+C.r*110)*32;
return float3(W*offset*.29+Ice*swirl,W*offset*.14+Ice*swirl*.4,-offset);
""",3,C=c,T=t,Ice=flake,W=wind),'WORLD_POSITION_OFFSET')
        output(shader('return lerp(float3(.41,.51,.61),float3(.91,.94,1),Ice);',3,Ice=flake),'EMISSIVE_COLOR')
        output(shader('return step(C.g,Amount)*(.3+Ice*.51);',1,Amount=amount,C=c,Ice=flake),'OPACITY')
    elif name=='Surf':
        mat.set_editor_property('blend_mode',u.BlendMode.BLEND_TRANSLUCENT)
        mat.set_editor_property('shading_model',u.MaterialShadingModel.MSM_UNLIT)
        output(shader(waves+'return float3(-47,26,9)*sin(T*1.6+q.y*.08)+float3(0,0,w*11);',3,T=t,P=p),'WORLD_POSITION_OFFSET')
        output(shader(waves+'return saturate(.33+.37*w+.29*sin(P.x*.26+sin(P.y*.21)*2+T*4));',1,T=t,P=p),'OPACITY')
        output(param('Power',1.6),'EMISSIVE_COLOR')
    elif name=='Falls':
        output(shader("""float f=.5+.28*sin(P.y*.47+sin(P.z*.034+T*6+P.y*.038)+sin(P.y*.067)*4)+.22*sin(P.y*.095+sin(P.z*.008+T*3));
return lerp(float3(.09,.35,.48),float3(.84,.96,1),f*.58+.24+.15*sin(P.z*.097+T*12+f*12));""",3,P=p,T=t),'BASE_COLOR')
        output(shader('return float3(0,0,12)*sin(P.x*.04+T*5+P.y*.04);',3,P=p,T=t),'WORLD_POSITION_OFFSET')
        output(param('Foam',.13),'EMISSIVE_COLOR')
    else:
        mat.set_editor_property('shading_model',u.MaterialShadingModel.MSM_UNLIT)
        output(shader('return C.rgb*Brightness;',3,C=c,Brightness=param('Power',2.0)),'EMISSIVE_COLOR')
        if name=='Mist':
            mat.set_editor_property('blend_mode',u.BlendMode.BLEND_TRANSLUCENT)
            output(param('Alpha',.24),'OPACITY')
    edit.layout_material_expressions(mat)

    assets.save_loaded_asset(mat)
    u.log('AETHERIA CREATED '+name)

