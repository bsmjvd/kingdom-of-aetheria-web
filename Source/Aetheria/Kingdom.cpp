#include "Kingdom.h"
#include "ProceduralMeshComponent.h"
#include "GameFramework/PlayerStart.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/GameUserSettings.h"
#include "Components/CapsuleComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/VolumetricCloudComponent.h"
#include "Components/AudioComponent.h"
#include "Components/PointLightComponent.h"
#include "Sound/SoundWaveProcedural.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "Engine/World.h"
#include "Engine/GameViewportClient.h"
#include "Engine/LocalPlayer.h"
#include "Engine/StaticMesh.h"
#include "Kismet/GameplayStatics.h"
#include "HAL/PlatformMemory.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Misc/CommandLine.h"
#include "DynamicRHI.h"
#include "RenderTimer.h"
#include "UnrealClient.h"

namespace
{
const TCHAR* Names[] = {TEXT("Clear"),TEXT("Trade clouds"),TEXT("Overcast"),TEXT("Drizzle"),TEXT("Rain"),TEXT("Downpour"),TEXT("Thunderstorm"),TEXT("Lightning"),TEXT("Sea fog"),TEXT("Morning mist"),TEXT("Gale"),TEXT("Cyclone"),TEXT("Heavy snow"),TEXT("Flurries"),TEXT("Blizzard"),TEXT("Hail"),TEXT("Sandstorm"),TEXT("Heatwave"),TEXT("Moonlight"),TEXT("After rain"),TEXT("Sunset"),TEXT("Aurora")};
// Precipitation, wind, haze, cloud cover, temperature, snow, lightning, waves.
const float Forecast[][8]={
{0,.2,.06,.04,30,0,0,.6},{0,.4,.11,.42,27,0,0,1},{0,.4,.35,1,22,0,0,1},
{.13,.31,.32,.68,21,0,0,.9},{.45,.55,.38,.8,20,0,0,1.25},{.9,.71,.52,.94,18,0,0,1.65},
{.85,.85,.45,.95,21,0,.57,2},{.3,.55,.27,.89,24,0,1,1.45},{0,.07,1,.78,20,0,0,.27},
{0,.08,.55,.23,19,0,0,.4},{0,.95,.23,.4,26,0,0,2},{1,1,.82,1,23,0,.9,3},
{0,.48,.6,.85,-6,.86,0,.76},{0,.12,.2,.53,-2,.25,0,.4},{0,1,.94,1,-14,1,0,1.7},
{.58,.68,.39,.83,2,.34,.17,1.5},{0,1,.87,.7,38,0,0,2},{0,.05,.28,.08,44,0,0,.2},
{0,.08,.08,.13,18,0,0,.28},{0,.27,.18,.41,24,0,0,.66},{0,.18,.2,.37,23,0,0,.49},{0,.18,.12,.18,-3,0,0,.38}};
const TCHAR* QualityNames[]={TEXT("Low"),TEXT("Medium"),TEXT("High"),TEXT("Ultra"),TEXT("Cinematic"),TEXT("Auto / 1660 Ti")};
const TCHAR* Scenarios[]={TEXT("Beach"),TEXT("Forest"),TEXT("Falls"),TEXT("Gate"),TEXT("GreatHall"),TEXT("Crown"),TEXT("Reef"),TEXT("Storm"),TEXT("Blizzard"),TEXT("Night"),TEXT("Traversal"),TEXT("Library"),TEXT("Quarters"),TEXT("Dungeon"),TEXT("Court"),TEXT("Moonlight"),TEXT("WeatherPanel"),TEXT("TimePanel"),TEXT("SettingsPanel")};
template<class T> T* Part(AActor* Owner, FVector Position=FVector::ZeroVector)
{
    T* Component=NewObject<T>(Owner);
    Component->SetMobility(EComponentMobility::Movable);
    if (!Owner->GetRootComponent()) Owner->SetRootComponent(Component);
    else Component->SetupAttachment(Owner->GetRootComponent());
    Component->SetRelativeLocation(Position);
    Component->RegisterComponent();
    return Component;
}
struct FCoastGeometry
{
    TArray<FVector> Points,Normals;
    TArray<FColor> Colors;
    TArray<int32> Faces;
    void Add(FVector A,FVector B,FVector C,FColor Tint)
    {
        FVector Normal=FVector::CrossProduct(B-A,C-A).GetSafeNormal();
        int Index=Points.Num();
        Points.Append({A,B,C});
        Normals.Append({Normal,Normal,Normal});
        Faces.Append({Index,Index+2,Index+1});
        Colors.Append({Tint,Tint,Tint});
    }
    UProceduralMeshComponent* Spawn(AActor* Owner,UMaterialInterface* Material,bool Solid,bool Shadow=true)
    {
        auto* Mesh=Part<UProceduralMeshComponent>(Owner);
        Mesh->SetCastShadow(Shadow);
        Mesh->SetCollisionEnabled(Solid?ECollisionEnabled::QueryAndPhysics:ECollisionEnabled::NoCollision);
        Mesh->SetCollisionResponseToAllChannels(ECR_Block);
        Mesh->bUseComplexAsSimpleCollision=true;
        Mesh->CreateMeshSection(0,Points,Faces,Normals,TArray<FVector2D>(),Colors,TArray<FProcMeshTangent>(),Solid);
        Mesh->SetMaterial(0,Material);
        return Mesh;
    }
};
}
AAetheriaMode::AAetheriaMode()
{
    DefaultPawnClass=AExplorer::StaticClass();
    HUDClass=ACoastHUD::StaticClass();
}
void AAetheriaMode::InitGame(const FString& Map,const FString& Options,FString& Error)
{
    Super::InitGame(Map,Options,Error);
    GetWorld()->SpawnActor<APlayerStart>(FVector(0,0,475),FRotator(14,0,0));
}
AExplorer::AExplorer()
{
    PrimaryActorTick.bCanEverTick=true;
    GetCapsuleComponent()->InitCapsuleSize(34,89);
    auto* Move=GetCharacterMovement();
    Move->GetNavAgentPropertiesRef().bCanCrouch=true;
    Move->MaxStepHeight=44;
    Move->JumpZVelocity=470;
    Move->MaxAcceleration=3200;
    Move->BrakingDecelerationFlying=4800;
    Move->SetWalkableFloorAngle(49);
}
void AExplorer::BuildCoast()
{
    Island=GetWorld()->SpawnActor<AActor>();
    Part<USceneComponent>(Island);
    for (const TCHAR* Name:{TEXT("Land"),TEXT("Stone"),TEXT("Leaves"),TEXT("Ocean"),TEXT("Falls"),TEXT("Glow"),TEXT("Mist"),TEXT("Wing"),TEXT("Sky"),TEXT("Precipitation"),TEXT("Surf")})
    {
        FString Path=FString::Printf(TEXT("/Game/Aetheria/M_%s.M_%s"),Name,Name);
        UMaterialInterface* Mat=LoadObject<UMaterialInterface>(nullptr,*Path);
        checkf(Mat,TEXT("Missing %s"),*Path);
        Materials.Add(UMaterialInstanceDynamic::Create(Mat,this));
    }
    TArray<uint8> Data;
    FString WorldFile=FPaths::ProjectContentDir()/TEXT("World/Coast.bin");
    if(FParse::Param(FCommandLine::Get(),TEXT("WalkTest")) && FParse::Param(FCommandLine::Get(),TEXT("TestGeometry")))
        WorldFile=FPaths::ProjectSavedDir()/TEXT("RouteTest.bin");
    if (!FFileHelper::LoadFileToArray(Data,*WorldFile))
    {
        UE_LOG(LogTemp,Fatal,TEXT("Missing cooked coast geometry"));
        return;
    }
    FMemoryReader Reader(Data);
    while (!Reader.AtEnd())
    {
        int32 TileX,TileY,Kind,Solid,Count;
        Reader<<TileX<<TileY<<Kind<<Solid<<Count;
        check(Count>0 && Count<2000000 && Kind>=0 && Kind<=13);
        FCoastGeometry Batch;
        for (int Index=0;Index<Count;Index++)
        {
            FVector3f A,B,C;
            uint32 Color;
            Reader.Serialize(&A,12);
            Reader.Serialize(&B,12);
            Reader.Serialize(&C,12);
            Reader<<Color;
            auto Linear=FLinearColor::FromSRGBColor(FColor(Color>>16,Color>>8,Color,255));
            Batch.Add(FVector(A)*100,FVector(B)*100,FVector(C)*100,Linear.ToFColor(false));
        }
        if (Kind==7 || Kind==12 || Kind==13)
        {
            int Total=Kind==7?3:Kind==13?14:22;
            for(int i=0;i<Total;i++)
            {
                auto* Flyer=Batch.Spawn(Island,Materials[Kind==12?0:7],false);
                Flyer->SetWorldScale3D(FVector(Kind==7?2.05:Kind==13?1.36:.9+i*.035));
                Flyers.Add(Flyer);
            }
        }
        else if(Kind==11)
        {
            Cape=Batch.Spawn(Island,Materials[0],false);
            Cape->SetVisibility(false);
        }
        else
        {
            auto* Section=Batch.Spawn(Island,Materials[Kind],Solid!=0,Kind<=2);
            if (Kind==2) Section->SetCullDistance(125000);
            if (Kind==8) Section->SetVisibility(false);
        }
    }
    FCoastGeometry Slab;
    Slab.Add(FVector(0,0,0),FVector(0,800,0),FVector(0,800,710),FColor(76,34,14));
    Slab.Add(FVector(0,0,0),FVector(0,800,710),FVector(0,0,710),FColor(76,34,14));
    Door=Slab.Spawn(Island,Materials[1],true);
    Door->SetWorldLocation(FVector(45140,2600,12414));
    FCoastGeometry Dust,Constellations,Luna,Bow,Veils;
    FRandomStream NightSeed(990);
    for(int i=0;i<1650;i++)
    {
        FVector Dir=NightSeed.VRand();
        Dir.Z=FMath::Abs(Dir.Z);
        FVector Center=Dir*173000;
        FVector Side=FVector::CrossProduct(Dir,FVector::UpVector).GetSafeNormal()*NightSeed.FRandRange(49,166);
        FVector Up=FVector::CrossProduct(Dir,Side);
        Constellations.Add(Center+Up,Center+Side-Up,Center-Side-Up,FColor(182,202,255));
        if(i<250)
        {
            FVector Dot=NightSeed.VRand()*NightSeed.FRandRange(140,1250);
            Dust.Add(Dot,Dot+FVector(2,1,0),Dot+FVector(0,1,2),FColor(85,210,118));
        }
    }
    Stars=Constellations.Spawn(Island,Materials[8],false,false);
    Motes=Dust.Spawn(Island,Materials[5],false,false);
    for(int i=0;i<80;i++)
    {
        double A=UE_TWO_PI*i/80,B=UE_TWO_PI*(i+1)/80;
        Luna.Add(FVector::ZeroVector,FVector(0,3540*cos(A),3540*sin(A)),FVector(0,3540*cos(B),3540*sin(B)),FColor(163,191,222));
        auto Arc=[](double Angle,double R){return FVector(97000,R*cos(Angle),R*sin(Angle));};
        for(int j=0;j<7;j++)
        {
            double R=73000+j*640;
            FColor Hue=FLinearColor::MakeFromHSV8(194-j*31,174,192).ToFColor(false);
            Bow.Add(Arc(A,R),Arc(A,R+640),Arc(B,R),Hue);
            Bow.Add(Arc(B,R),Arc(A,R+640),Arc(B,R+640),Hue);
        }
        auto Curtain=[](double Angle,double H){return FVector(76000+13000*cos(Angle*5),90000*cos(Angle),H+12600*sin(Angle*4));};
        FColor Tint(20,195,119+77*sin(A*3));
        Veils.Add(Curtain(A,35000),Curtain(A,55500),Curtain(B,35000),Tint);
        Veils.Add(Curtain(B,35000),Curtain(A,55500),Curtain(B,55500),Tint);
    }
    Moon=Luna.Spawn(Island,Materials[8],false,false);
    Rainbow=Bow.Spawn(Island,Materials[6],false,false);
    Aurora=Veils.Spawn(Island,Materials[6],false,false);
    FCoastGeometry Drops,Ice;
    FRandomStream Stream(599);
    for(int i=0;i<1900;i++)
    {
        int Phase=Stream.RandRange(0,255);
        FVector P(Stream.FRandRange(-1100,1100),Stream.FRandRange(-1100,1100),850-1700*Phase/255.);
        FColor Seed(Phase,Stream.RandRange(1,255),205);
        Drops.Add(P,P+FVector(1.6,1.6,0),P+FVector(-4,0,42),Seed);
        Ice.Add(P,P+FVector(3.7,3,0),P+FVector(-1,0,4.1),Seed);
    }
    Rain=Drops.Spawn(Island,Materials[9],false,false);
    Rain->SetVisibility(false);
    Flakes=Ice.Spawn(Island,Materials[9],false,false);
    Flakes->SetVisibility(false);
    Sun=Part<UDirectionalLightComponent>(Island);
    Sun->SetAtmosphereSunLight(true);
    Sun->SetDynamicShadowDistanceMovableLight(42000);
    Sun->SetWorldRotation(FRotator(-38,146,0));
    Part<USkyAtmosphereComponent>(Island);
    Clouds=Part<UVolumetricCloudComponent>(Island);
    Clouds->SetLayerBottomAltitude(1.1);
    Clouds->SetLayerHeight(5);
    Clouds->SetViewSampleCountScale(.65);
    Sky=Part<USkyLightComponent>(Island);
    Sky->SetRealTimeCapture(true);
    Sky->SetLowerHemisphereColor(FLinearColor(.17,.21,.25));
    Sky->SetCastShadows(false);
    Fog=Part<UExponentialHeightFogComponent>(Island);
    Fog->SetFogHeightFalloff(.21);
    Fog->SetStartDistance(2200);
    for(int i=0;i<6;i++)
    {
        auto* Light=Part<UPointLightComponent>(Island,FVector(46200+i*1000,3000,12950));
        Light->SetLightColor(FLinearColor(1,.47,.16));
        Light->SetIntensity(26000);
        Light->SetAttenuationRadius(1750);
        Light->SetCastShadows(false);
    }
    for (const FVector& Point : {FVector(48200,-1600,12770),FVector(49800,-1600,12770),FVector(22100,-7100,420)})
    {
        auto* Lamp=Part<UPointLightComponent>(Island,Point);
        Lamp->SetLightColor(FLinearColor(1,.52,.23));
        Lamp->SetIntensity(15500);
        Lamp->SetAttenuationRadius(1960);
        Lamp->SetCastShadows(false);
    }
    UE_LOG(LogTemp,Display,TEXT("Aetheria coast loaded (%d bytes)"),Data.Num());
}
void AExplorer::BeginPlay()
{
    Super::BeginPlay();
    Testing=FParse::Param(FCommandLine::Get(),TEXT("AetherBench"));
    BuildCoast();
    SetupAudio();
    Preset(1);
    FMemory::Memcpy(Weather,Desired,sizeof(Weather));
    Atmosphere(.1f);
    SetActorLocation(FVector(0,0,465),false);
    if (Controller) Controller->SetControlRotation(FRotator(14,0,0));
    if(APlayerController* PC=Cast<APlayerController>(Controller))
    {
        PC->SetInputMode(FInputModeGameOnly());
        PC->bShowMouseCursor=false;
    }
    FParse::Value(FCommandLine::Get(),TEXT("Quality="),Detail);
    Detail=FMath::Clamp(Detail,0,5);
    ApplyQuality();
    if (Testing)
    {
        Flight=true;
        SetView(0);
    }
}

void AExplorer::SetupAudio()
{
    const TCHAR* Files[]={TEXT("Surf"),TEXT("Wind"),TEXT("Cascade"),TEXT("Shower"),TEXT("Thunder"),TEXT("Bird"),TEXT("Embers"),TEXT("Step")};
    for(int i=0;i<8;i++)
    {
        auto* Channel=Part<UAudioComponent>(Island);
        auto* Clip=NewObject<USoundWaveProcedural>(Channel);
        Clip->SetSampleRate(24000);
        Clip->NumChannels=1;
        Clip->Duration=INDEFINITELY_LOOPING_DURATION;
        TArray<uint8> Pcm;
        FFileHelper::LoadFileToArray(Pcm,*(FPaths::ProjectContentDir()/TEXT("World")/(FString(Files[i])+TEXT(".pcm"))));
        if (i==4 || i==7)
        {
            Clip->Duration=i==4?7:.4;
            Clip->OnSoundWaveProceduralUnderflow.BindLambda([Pcm](USoundWaveProcedural* Wave,int32){ if(Pcm.Num()) Wave->QueueAudio(Pcm.GetData(),Pcm.Num()); });
        }
        else
        {
            if(Pcm.Num()) Clip->QueueAudio(Pcm.GetData(),Pcm.Num());
            Clip->OnSoundWaveProceduralUnderflow.BindLambda([Pcm](USoundWaveProcedural* Wave,int32){ if(Pcm.Num()) Wave->QueueAudio(Pcm.GetData(),Pcm.Num()); });
        }
        Channel->SetSound(Clip);
        if (i==2 || i==5 || i==6)
        {
            Channel->bOverrideAttenuation=true;
            Channel->AttenuationOverrides.AttenuationShapeExtents=FVector(500,0,0);
            Channel->AttenuationOverrides.FalloffDistance=i==6?2300:22000;
            Channel->SetWorldLocation(i==2?FVector(24400,7200,400):i==5?FVector(4100,5900,1150):FVector(48700,3000,12700));
        }
        Sounds.Add(Channel);
        Channel->SetVolumeMultiplier(.12);
        if(i!=4 && i!=7) Channel->Play();
    }
}
void AExplorer::UpdateAudio(float Dt)
{
    float Shelter=Indoors?.18f:1.f;
    Sounds[0]->SetVolumeMultiplier(Shelter*FMath::Clamp(.28f-float(FMath::Abs(GetActorLocation().Z))*.00004f,.02f,.26f));
    Sounds[1]->SetVolumeMultiplier(Shelter*(.035+Weather[1]*.27));
    Sounds[2]->SetVolumeMultiplier(.48);
    Sounds[3]->SetVolumeMultiplier(Shelter*Weather[0]*.46);
    Sounds[5]->SetVolumeMultiplier((1-Weather[0])*.065);
    for(UAudioComponent* Sound:Sounds)
    {
        Sound->SetLowPassFilterEnabled(Swimming || Indoors);
        Sound->SetLowPassFilterFrequency(Swimming?550:2200);
    }
    if(Thunder>0 && (Thunder-=Dt)<=0)
    {
        CastChecked<USoundWaveProcedural>(Sounds[4]->Sound)->ResetAudio();
        Sounds[4]->SetVolumeMultiplier(.7);
        Sounds[4]->Play();
    }
    SoundClock-=Dt;
    if(GetCharacterMovement()->IsMovingOnGround() && GetVelocity().Size2D()>35 && SoundClock<=0)
    {
        SoundClock=GetVelocity().Size2D()>540?.31:.49;
        CastChecked<USoundWaveProcedural>(Sounds[7]->Sound)->ResetAudio();
        Sounds[7]->SetPitchMultiplier(GetActorLocation().Z>12000?1.52:.8);
        Sounds[7]->Play();
    }
}
void AExplorer::Preset(int Choice)
{
    Climate=(Choice+22)%22;
    FMemory::Memcpy(Desired,Forecast[Climate],sizeof(Desired));
    if(Climate==18 || Climate==21) Hours=23;
    if(Climate==20) Hours=17.6;
    if(Climate==9) Hours=6.7;
    if(Climate==19) Soak=.88;
}
void AExplorer::Atmosphere(float Dt)
{
    Age+=Dt;
    Hours=FMath::Fmod(Hours+Dt*ClockRate/150.f,24.f);
    LunarDay=FMath::Fmod(LunarDay+Dt*ClockRate/3600.f,29.53f);
    if(Automatic && (Cycle+=Dt)>110)
    {
        Cycle=0;
        Preset(FMath::RandRange(0,21));
    }
    for(int i=0;i<8;i++) Weather[i]=FMath::FInterpTo(Weather[i],Desired[i],Dt,4.f/Blend);
    Soak=FMath::Clamp(Soak+Dt*(Weather[0]*.15f-.009f),0.f,1.f);
    Snow=FMath::Clamp(Snow+Dt*(Weather[5]*.055f-FMath::Max(0.f,Weather[4])*.002f),0.f,1.f);
    if(Flash<=0 && FMath::FRand()<Dt*Weather[6]*.4)
    {
        Flash=.24;
        Thunder=FMath::FRandRange(.6,3.4);
    }
    Flash=FMath::Max(0.f,Flash-Dt);
    FVector Loc=GetActorLocation();
    bool Below=Loc.Z<-56;
    Indoors=(Loc.X>45100 && Loc.X<52100 && Loc.Y>1400 && Loc.Y<4600 && Loc.Z<14600)
        ||(Loc.X>20000 && Loc.X<26800 && Loc.Y>-8500 && Loc.Y<-5800 && Loc.Z<1100)
        ||(Loc.X>47500 && Loc.X<50300 && Loc.Y<200 && Loc.Y>-3200 && Loc.Z<13200);
    float Strength=FMath::Max(Weather[0],Weather[5]);
    if(Strength>.04 && !Indoors)
    {
        FHitResult Cover;
        FCollisionQueryParams Scan;
        Scan.AddIgnoredActor(this);
        Indoors=GetWorld()->LineTraceSingleByChannel(Cover,Loc,Loc+FVector(0,0,5500),ECC_Visibility,Scan);
    }
    Rain->SetVisibility(!Below && !Indoors && Weather[0]>.04);
    Flakes->SetVisibility(!Below && !Indoors && Weather[5]>.04);
    if (Strength>.04)
    {
        Flakes->SetWorldLocation(Loc+FVector(0,0,60));
        Rain->SetWorldLocation(Loc+FVector(0,0,60));
        Materials[9]->SetScalarParameterValue(TEXT("Flake"),Weather[5]>.1?1:0);
        Materials[9]->SetScalarParameterValue(TEXT("Amount"),Strength);
        Materials[9]->SetScalarParameterValue(TEXT("Wind"),Weather[1]);
    }
    for (int i=0;i<Flyers.Num();i++)
    {
        auto* Bird=Flyers[i].Get();
        float A=Age*(i<3?.057f:.27f)+i*2.36f;
        FVector Pos;
        if(i<3)
        {
            Pos=FVector(6800+2600*sin(A),-2670+4040*sin(A*.89+i),4110+930*sin(A*.7));
            if(i==1) Pos=FVector(14300+1400*sin(A),6800+2200*cos(A),5900+620*sin(A));
            if(i==2) Pos=FVector(16800+3200*sin(A),-8400+3100*cos(A),3800+730*sin(A));
        }
        else if (i<25) Pos=FVector(10700+1400*cos(A),-4300+i*145+820*sin(A),-980+155*cos(A));
        else Pos=FVector(14000+2700*cos(A),-6900+(i-25)*340+1800*sin(A),7600+500*cos(A*.7));
        Bird->SetVisibility((i>=3 && i<25) || Weather[1]<.83);
        Bird->SetWorldLocationAndRotation(Pos,FRotator(0,90+27*sin(A),13*cos(A)));
    }
    UpdateClock-=Dt;
    if(UpdateClock>0 && Flash<=0) return;
    UpdateClock=.08;
    float S=FMath::Sin((Hours-6)*PI/12);
    float Day=FMath::Clamp(S*5+.25f,0.f,1.f);
    Stars->SetVisibility(Day<.3 && !Below);
    Stars->SetWorldLocationAndRotation(Loc,FRotator(0,Hours*15,0));
    Moon->SetVisibility(Day<.3 && !Below);
    FVector MoonDir=FRotator(FMath::Abs(S)*39+4,(Hours-23)*15+14,0).Vector();
    Moon->SetWorldLocationAndRotation(Loc+MoonDir*155000,MoonDir.Rotation());
    Moon->SetWorldScale3D(FVector(1,.08+.92*FMath::Abs(sin(PI*LunarDay/29.53)),1));
    Rainbow->SetVisibility(Climate==19 && !Below);
    Rainbow->SetWorldLocation(Loc);
    Aurora->SetVisibility(Climate==21 && !Below);
    Aurora->SetWorldLocationAndRotation(Loc,FRotator(0,10*sin(Age*.08),0));
    Motes->SetVisibility((Below || Day<.3) && !Indoors);
    Motes->SetWorldLocationAndRotation(Loc+FVector(0,0,41*sin(Age)),FRotator(0,Age*3,0));
    Sun->SetWorldRotation(FRotator(-FMath::Abs(S)*51-1,Hours*15+56,0));
    Sun->SetLightColor(FMath::Lerp(FLinearColor(.26,.45,.88),FMath::Lerp(FLinearColor(1,.35,.11),FLinearColor(1,.924,.825),FMath::Clamp(S*2,0.f,1.f)),Day));
    Sun->SetIntensity(.52+Day*10.8*(1.14-.78*Weather[3])+Flash*144);
    Sky->SetIntensity(.76+Day*.79);
    Fog->SetFogDensity(Below?.22f:.006f+Weather[2]*Weather[2]*.13f);
    Fog->SetStartDistance(Below?0:1300);
    Fog->SetFogInscatteringColor(Below?FLinearColor(.014,.3,.36):Climate==16?FLinearColor(.61,.32,.12):FLinearColor(.43,.64,.87)*(.12+Day*.88));
    Clouds->SetVisibility(Weather[3]>.08 && Detail!=0);
    Clouds->SetLayerHeight(1.5+Weather[3]*7.5);
    Materials[3]->SetScalarParameterValue(TEXT("Wave"),Weather[7]);
    Materials[2]->SetScalarParameterValue(TEXT("Wind"),Weather[1]*2);
    Materials[5]->SetScalarParameterValue(TEXT("Power"),.65+7*(1-Day));
    Materials[10]->SetScalarParameterValue(TEXT("Power"),.09+1.42*Day);
    Materials[6]->SetScalarParameterValue(TEXT("Alpha"),.12+Strength*.46);
    for(int i=0;i<3;i++)
    {
        Materials[i]->SetScalarParameterValue(TEXT("Wet"),Soak);
        Materials[i]->SetScalarParameterValue(TEXT("Snow"),Snow);
    }
}
void AExplorer::CalcCamera(float Dt,FMinimalViewInfo& View)
{
    Super::CalcCamera(Dt,View);
    View.Rotation=GetControlRotation();
    View.Location=GetPawnViewLocation();
    View.FOV=Photo?PhotoFov:Fov;
    if(HeadBob && GetCharacterMovement()->IsMovingOnGround()) View.Location.Z+=2.3*sin(Bob);
    if(Third)
    {
        FVector End=View.Location-View.Rotation.Vector()*360+FVector(0,0,77);
        FHitResult Hit;
        FCollisionQueryParams Params;
        Params.AddIgnoredActor(this);
        if(GetWorld()->LineTraceSingleByChannel(Hit,View.Location,End,ECC_Visibility,Params)) End=Hit.Location+Hit.Normal*12;
        View.Location=End;
    }
    if(View.Location.Z<0)
    {
        View.PostProcessBlendWeight=1;
        View.PostProcessSettings.bOverride_SceneColorTint=true;
        View.PostProcessSettings.SceneColorTint=FLinearColor(.18,.72,.81);
    }
}
int AExplorer::RowCount() const
{
    return Panel==1?11:Panel==2?3:8;
}
FString AExplorer::Row(int Index) const
{
    if(Panel==1)
    {
        static const TCHAR* Labels[]={TEXT("Rain"),TEXT("Wind"),TEXT("Fog"),TEXT("Cloud cover"),TEXT("Temperature C"),TEXT("Snow"),TEXT("Lightning"),TEXT("Swell")};
        if(Index==0) return FString::Printf(TEXT("Sky     %s"),Names[Climate]);
        if(Index==9) return FString::Printf(TEXT("Transition     %.0f s"),Blend);
        if(Index==10) return Automatic?TEXT("Weather cycle     Auto"):TEXT("Weather cycle     Manual");
        return FString::Printf(TEXT("%s     %.2f"),Labels[Index-1],Desired[Index-1]);
    }
    if(Panel==2)
    {
        if(Index==0) return FString::Printf(TEXT("Hour      %02d : %02d"),int(Hours),int(Hours*60)%60);
        if(Index==1) return FString::Printf(TEXT("Rate      %.1f x"),ClockRate);
        return ClockRate==0?TEXT("Resume time"):TEXT("Freeze time");
    }
    switch(Index)
    {
        case 0:return TEXT("Return to the coast");
        case 1:return FString::Printf(TEXT("Quality      %s"),QualityNames[Detail]);
        case 2:return FString::Printf(TEXT("Output      %s"),Resolution==0?TEXT("1080p"):Resolution==1?TEXT("1440p"):TEXT("2160p"));
        case 3:return FString::Printf(TEXT("Field of view      %.0f"),Fov);
        case 4:return FString::Printf(TEXT("Look sensitivity      %.3f"),Sensitivity);
        case 5:return HeadBob?TEXT("Head bob      On"):TEXT("Head bob      Off");
        case 6:return TEXT("Return to beach");
        default:return TEXT("Quit to desktop");
    }
}
void AExplorer::ApplyQuality()
{
    auto* Settings=GEngine->GetGameUserSettings();
    if(!Settings) return;
    int Tier=Detail==5?1:Detail;
    Settings->SetOverallScalabilityLevel(Tier);
    Settings->SetResolutionScaleValueEx(Detail==5?84:60+Tier*10);
    Settings->SetVSyncEnabled(false);
    Settings->SetFrameRateLimit(0);
    Settings->ApplyNonResolutionSettings();
    IConsoleManager::Get().FindConsoleVariable(TEXT("r.ScreenPercentage"))->Set(Detail==5?84.f:60.f+Tier*10,ECVF_SetByCode);
    Clouds->SetVisibility(Tier>0);
    Sun->SetDynamicShadowDistanceMovableLight(Tier==0?0:Tier*16000+14000);
}
void AExplorer::Change(int Sign)
{
    if(Panel==1)
    {
        if(Cursor==0) Preset(Climate+Sign);
        else if(Cursor<9)
        {
            int I=Cursor-1;
            Desired[I]=FMath::Clamp(Desired[I]+Sign*(I==4?1.f:.05f),I==4?-30.f:0.f,I==4?48.f:I==7?3.f:1.f);
        }
        else if(Cursor==9) Blend=FMath::Clamp(Blend+Sign,.5f,90.f);
        else Automatic=!Automatic;
    }
    if(Panel==2)
    {
        if(Cursor==0) Hours=FMath::Fmod(Hours+24+Sign*.5f,24.f);
        if(Cursor==1) ClockRate=FMath::Clamp(ClockRate+Sign*.5f,0.f,60.f);
        if(Cursor==2) ClockRate=ClockRate==0?1:0;
    }
    if(Panel==3)
    {
        switch(Cursor)
        {
            case 0: Panel=0; break;
            case 1: Detail=(Detail+6+Sign)%6; ApplyQuality(); break;
            case 2:
            {
                Resolution=(Resolution+3+Sign)%3;
                auto* Settings=GEngine->GetGameUserSettings();
                Settings->SetScreenResolution(Resolution==0?FIntPoint(1920,1080):Resolution==1?FIntPoint(2560,1440):FIntPoint(3840,2160));
                Settings->ApplyResolutionSettings(false);
                break;
            }
            case 3: Fov=FMath::Clamp(Fov+Sign*2,40.f,115.f); break;
            case 4: Sensitivity=FMath::Clamp(Sensitivity+Sign*.01f,.015f,.6f); break;
            case 5: HeadBob=!HeadBob; break;
            case 6: SetActorLocation(FVector(0,0,470)); Controller->SetControlRotation(FRotator(14,0,0)); Panel=0; Flight=false; break;
            case 7: FPlatformMisc::RequestExit(false); break;
        }
    }
}

void AExplorer::ReadControls(float Dt)
{
    auto* PC=Cast<APlayerController>(Controller);
    if (!PC) return;
    auto Tap=[PC](FKey Key){return PC->WasInputKeyJustPressed(Key);};
    auto Down=[PC](FKey Key){return PC->IsInputKeyDown(Key);};
    if(Tap(EKeys::G) || Tap(EKeys::T) || Tap(EKeys::Escape))
    {
        int Next=Tap(EKeys::G)?1:Tap(EKeys::T)?2:3;
        Panel=Panel==Next || (Next==3 && Panel)?0:Next;
        Cursor=0;
    }
    
    if(Tap(EKeys::F3)) Stats=!Stats;
    if(Tap(EKeys::P))
    {
        Photo=!Photo;
        if(Photo) { BeforePhoto=Flight; Flight=true; PhotoFov=Fov; }
        else Flight=BeforePhoto;
    }
    if(Photo)
    {
        if(Tap(EKeys::MouseScrollUp)) PhotoFov=FMath::Max(20.f,PhotoFov-3);
        if(Tap(EKeys::MouseScrollDown)) PhotoFov=FMath::Min(115.f,PhotoFov+3);
        if(Tap(EKeys::Enter)) FScreenshotRequest::RequestScreenshot(false);
    }
    if(Panel)
    {
        if(Tap(EKeys::Down) || Tap(EKeys::S)) Cursor=(Cursor+1)%RowCount();
        if(Tap(EKeys::Up) || Tap(EKeys::W)) Cursor=(Cursor+RowCount()-1)%RowCount();
        if(Tap(EKeys::Left) || Tap(EKeys::A)) Change(-1);
        if(Tap(EKeys::Right) || Tap(EKeys::D) || Tap(EKeys::Enter)) Change(1);
        GetCharacterMovement()->StopMovementImmediately();
        return;
    }
    float X=0,Y=0;
    PC->GetInputMouseDelta(X,Y);
    FRotator Look=PC->GetControlRotation().GetNormalized();
    Look.Yaw+=X*Sensitivity;
    Look.Pitch=FMath::Clamp(Look.Pitch+Y*Sensitivity,-88.,88.);
    PC->SetControlRotation(Look);
    if(Tap(EKeys::F)) Flight=!Flight;
    if(Tap(EKeys::V))
    {
        Third=!Third;
        Cape->SetVisibility(Third);
    }
    if(Tap(EKeys::E))
    {
        FVector Position=GetActorLocation();
        if(FVector::Dist(Position,FVector(45140,3000,12504))<760) Open=!Open;
        if(FVector::Dist(Position,FVector(51300,3000,12580))<420) Hours=18;
        if(FMath::Abs(Position.X-49600)<240 && Position.Y>-3100 && Position.Y<0 && FMath::Abs(Position.Z-12500)<300) Hours=7;
    }
    auto* Move=GetCharacterMovement();
    Swimming=!Flight && GetActorLocation().Z<35;
    bool Fast=Down(EKeys::LeftShift);
    Move->MaxWalkSpeed=Fast?815:420;
    Move->MaxFlySpeed=Flight?(Fast?6200:1860):(Fast?600:340);
    if(Flight || Swimming)
    {
        if(!Move->IsFlying()) Move->SetMovementMode(MOVE_Flying);
        AddMovementInput(FVector::UpVector,int(Down(EKeys::SpaceBar))-int(Down(EKeys::LeftControl)));
    }
    else
    {
        if(Move->IsFlying()) Move->SetMovementMode(MOVE_Falling);
        if(Tap(EKeys::SpaceBar)) Jump();
        if(!Down(EKeys::SpaceBar)) StopJumping();
        if(Down(EKeys::LeftControl)) Crouch(); else UnCrouch();
        Look.Pitch=0;
    }
    AddMovementInput(Look.Vector(),int(Down(EKeys::W))-int(Down(EKeys::S)));
    AddMovementInput(FRotationMatrix(Look).GetUnitAxis(EAxis::Y),int(Down(EKeys::D))-int(Down(EKeys::A)));
    Bob+=Dt*GetVelocity().Size2D()*.025;
    Cape->SetWorldLocationAndRotation(GetActorLocation(),FRotator(0,Look.Yaw,0));
}
void AExplorer::SetView(int Scenario)
{
    struct FShot { double X,Y,Z,Pitch,Yaw; };
    const FShot Shots[]={
        {0,0,4.46,14,0},{242,163,78,6,9},{147,66,5,21,2},
        {269,151,143,10,-30},{457,30,125.2,6,0},{440,67,314,-31,-143},
        {96,-23,-9,-16,5},{0,0,4.46,14,0},{384,79,126,14,-3},{463,30,125.2,6,0},{0,0,20,9,0},
        {482,0,125.1,1,-66},{498,0,125.1,0,-96},{211,-71,2.03,4,0},{384,77,126,12,-22},
        {0,0,4.46,14,0},{0,0,4.46,14,0},{0,0,4.46,14,0},{0,0,4.46,14,0}};
    Scene=Scenario;
    Panel=Scene>=16?Scene-15:0;
    auto S=Shots[Scene];
    GetCharacterMovement()->SetMovementMode(MOVE_Flying);
    SetActorLocation(FVector(S.X,S.Y,S.Z)*100,false,nullptr,ETeleportType::TeleportPhysics);
    Controller->SetControlRotation(FRotator(S.Pitch,S.Yaw,0));
    Hours=10.6;
    Preset(Scene==7?6:Scene==8?14:(Scene==9 || Scene==15)?18:1);
    FMemory::Memcpy(Weather,Desired,sizeof(Weather));
    Snow=Scene==8?.78:0;
    Soak=Scene==7?.83:0;
    UpdateClock=0;
    Start=Previous=FPlatformTime::Seconds();
    Samples=TEXT("frame_ms,game_ms,render_ms,gpu_ms,process_peak_mib\n");
}
void AExplorer::Benchmark(float Dt)
{
    double Now=FPlatformTime::Seconds(),Elapsed=Now-Start;
    if(Scene==10)
    {
        double F=FMath::Clamp((Elapsed-2)/9.,0.,1.);
        SetActorLocation(FVector(90000*F,13300*sin(F*PI),2000+27000*F),false,nullptr,ETeleportType::TeleportPhysics);
    }
    static int Captured=-1;
    if(Elapsed>1.5 && Captured!=Scene)
    {
        Captured=Scene;
        FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir()/TEXT("Screenshots")/(FString(Scenarios[Scene])+TEXT(".png")),Scene>=16,false);
    }
    if(Elapsed>3)
    {
        Samples+=FString::Printf(TEXT("%.4f,%.4f,%.4f,%.4f,%.1f\n"),(Now-Previous)*1000,
            FPlatformTime::ToMilliseconds64(GGameThreadTime),FPlatformTime::ToMilliseconds64(GRenderThreadTime),
            FPlatformTime::ToMilliseconds64(RHIGetGPUFrameCycles()),FPlatformMemory::GetStats().PeakUsedPhysical/1048576.);
    }
    Previous=Now;
    if(Elapsed>(FParse::Param(FCommandLine::Get(),TEXT("QuickTour"))?2.6:11.0))
    {
        FFileHelper::SaveStringToFile(Samples,*(FPaths::ProjectSavedDir()/(FString(Scenarios[Scene])+TEXT(".csv"))),FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM);
        if(Scene==(FParse::Param(FCommandLine::Get(),TEXT("QuickTour"))?18:10)) FPlatformMisc::RequestExit(false);
        else SetView(Scene+1);
    }
}
void AExplorer::Tick(float Dt)
{
    Super::Tick(Dt);
    if(!Island || !Controller) return;
    FrameMs=FMath::Lerp(FrameMs,1000*Dt,.075f);
    if(FirstFrame)
    {
        FirstFrame=false;
        if(!Testing) Controller->SetControlRotation(FRotator(14,0,0));
        UE_LOG(LogTemp,Display,TEXT("Aetheria quality %d, primary rendering %.1f percent"),Detail,IConsoleManager::Get().FindConsoleVariable(TEXT("r.ScreenPercentage"))->GetFloat());
    }
    if(FParse::Param(FCommandLine::Get(),TEXT("StartCheck")) && Age>2)
    {
        static bool Taken=false;
        if(!Taken)
        {
            Taken=true;
            FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir()/TEXT("Screenshots/Arrival.png"),false,false);
        }
        if(Age>3) FPlatformMisc::RequestExit(false);
    }
    if(FParse::Param(FCommandLine::Get(),TEXT("WalkTest")))
    {
        static TArray<FVector2D> Route;
        static int Step=0;
        static float Timeout=0;
        if(Route.IsEmpty())
        {
            Route.Append({{10,19},{27,49},{47,84},{66,116}});
            for(int i=1;i<=100;i++) Route.Add({66+i*3.15,116+48*sin(PI*i/100)});
            Route.Append({{384,106},{384,78},{427,78},{427,67},{434.65,67}});
            for(int i=1;i<=7*96;i++)
            {
                double A=PI+UE_TWO_PI*i/96;
                Route.Add({450+15.35*cos(A),67+15.35*sin(A)});
            }
        }
        FVector2D Difference=Route[Step]*100-FVector2D(GetActorLocation());
        GetCharacterMovement()->MaxWalkSpeed=600;
        AddMovementInput(FVector(Difference.GetSafeNormal(),0));
        if(Difference.Size()<54)
        {
            if(Step%20==0) UE_LOG(LogTemp,Display,TEXT("Walk step %d at %s"),Step,*GetActorLocation().ToString());
            Timeout=0;
            Step++;
            if(Step==Route.Num())
            {
                UE_LOG(LogTemp,Display,TEXT("Walk finished at %s"),*GetActorLocation().ToString());
                Step=0;
                FPlatformMisc::RequestExit(false);
            }
        }
        else if((Timeout+=Dt)>12)
        {
            UE_LOG(LogTemp,Error,TEXT("Walk blocked at step %d target %s position %s"),Step,*Route[Step].ToString(),*GetActorLocation().ToString());
            FPlatformMisc::RequestExit(false);
        }
        return;
    }
    if(Testing) Benchmark(Dt);
    else ReadControls(Dt);
    if((Panel==3 || Photo) && !Testing) return;
    Atmosphere(Dt);
    UpdateAudio(Dt);
    DoorAngle=FMath::FInterpConstantTo(DoorAngle,Open?-96.f:0.f,Dt,59);
    Door->SetWorldRotation(FRotator(0,DoorAngle,0));
}
void ACoastHUD::DrawHUD()
{
    Super::DrawHUD();
    auto* Visitor=Cast<AExplorer>(GetOwningPawn());
    if(!Visitor || !Canvas) return;
    float Scale=FMath::Clamp(Canvas->SizeY/820.f,.72f,2.5f);
    FLinearColor Ivory(.99,.93,.76),Accent(.52,.92,.85);
    if(Visitor->Stats && !Visitor->Photo)
        DrawText(FString::Printf(TEXT("%.1f fps    %.2f ms   /   %.0f m"),1000/Visitor->FrameMs,Visitor->FrameMs,Visitor->GetActorLocation().Z/100),Ivory,30,30,GEngine->GetMediumFont(),Scale);
    if(!Visitor->Panel)
    {
        if(Visitor->Photo) return;
        FVector Position=Visitor->GetActorLocation();
        FString Hint;
        if(FVector::Dist(Position,FVector(45140,3000,12504))<760) Hint=TEXT("E    Move the hall door");
        if(FVector::Dist(Position,FVector(51300,3000,12580))<420) Hint=TEXT("E    Call dusk from the throne");
        if(FMath::Abs(Position.X-49600)<240 && Position.Y>-3100 && Position.Y<0 && FMath::Abs(Position.Z-12500)<300) Hint=TEXT("E    Rest until morning");
        if(!Hint.IsEmpty()) DrawText(Hint,Ivory,Canvas->SizeX*.42,Canvas->SizeY*.79,GEngine->GetMediumFont(),Scale);
        return;
    }
    float Left=Canvas->SizeX*.5f-215*Scale;
    float Height=(140+Visitor->RowCount()*36)*Scale;
    float Top=(Canvas->SizeY-Height)/2;
    DrawRect(FLinearColor(.008,.025,.039,.94),Left,Top,430*Scale,Height);
    DrawRect(Accent,Left,Top,430*Scale,2*Scale);
    auto Label=[&](FString Text,float Y,FLinearColor Color,float Size)
    {
        DrawText(Text,Color,Left+30*Scale,Top+Y*Scale,GEngine->GetMediumFont(),Size*Scale);
    };
    Label(Visitor->Panel==1?TEXT("Weather"):Visitor->Panel==2?TEXT("Time of day"):TEXT("Kingdom of Aetheria"),24,Ivory,1.5);
    for(int i=0;i<Visitor->RowCount();i++)
    {
        bool Active=Visitor->Cursor==i;
        if(Active) DrawRect(FLinearColor(.07,.23,.26,.9),Left+16*Scale,Top+(68+i*36)*Scale,398*Scale,34*Scale);
        Label(Visitor->Row(i),74+i*36,Active?Accent:Ivory,1);
    }
    Label(TEXT("Arrows to adjust     Enter to select     Esc to close"),Height/Scale-40,Accent,.79);
}
