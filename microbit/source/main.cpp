// The program in a micro:bit V2 that talks with Lilina's Adventure over Bluetooth. What Scratch's own program for the board does is done here in the same bytes, so the page need not know which of the two it meets;
// on top of that the microphone and the speaker, which Scratch's does not have. The other end: src/microbit.ts and src/microbit-link.ts, where the bytes are described too. Built by microbit/build.sh.
// created 2026-12-31 by Claude Code. Written down anew: Scratch gives its program away only as a .hex.
//
// It says, 20 bytes, about 33 times a second and at once when a loud or a quiet sound begins:
//   0-3 tilted to the right and back, tenths of a degree, high byte first; 4, 5 buttons A and B; 6-8 pins 0-2 joined to GND; 9 gestures: 1 shaken, 2 thrown, 4 moved
//   10-12 "LA" and the version of this, 1; 13 how loud, 0-255, 0 while the microphone is off; 14 bits: 1 loud, 2 quiet; 15 the number of the last sound that has been played to its end
// It is told:
//   0x81 letters; 0x82 five rows of lights, the left one lowest; 0x90 1 or 0: the microphone on or off; 0x91 number, which: a sound of its own; 0x92 number, hertz (2), milliseconds (2): a tone; 0x93 no more sound
#include "MicroBit.h"
#include "MicroBitBLEService.h"

MicroBit uBit;

static const int LONGEST = 20, SAYS = 0, TOLD = 1;
static const uint8_t BASE[16] = { 0x52, 0x61, 0x00, 0x00, 0xfa, 0x7e, 0x42, 0xab, 0x85, 0x0b, 0x7c, 0x80, 0x22, 0x00, 0x97, 0xcc };

/** One thing it was told; a later one of the same kind takes its place. Written while the radio interrupts. */
struct Order { volatile uint8_t length; uint8_t bytes[LONGEST]; };
static Order lights, sound, microphone;

class Talk : public MicroBitBLEService
{
    uint8_t said[LONGEST], heard[LONGEST];
    MicroBitBLEChar chars[2];

    public:
    Talk()
    {
        memclr(said, sizeof(said));
        memclr(heard, sizeof(heard));
        bs_uuid_type = BLE_UUID_TYPE_BLE; // the service has a short number, its two parts long ones
        CreateService(0xf005);
        RegisterBaseUUID(BASE);
        CreateCharacteristic(SAYS, 0xda01, said, sizeof(said), sizeof(said), microbit_propREAD | microbit_propNOTIFY);
        CreateCharacteristic(TOLD, 0xda02, heard, 0, sizeof(heard), microbit_propWRITE | microbit_propWRITE_WITHOUT);
    }
    int characteristicCount() { return 2; }
    MicroBitBLEChar *characteristicPtr(int i) { return &chars[i]; }

    void onDataWritten(const microbit_ble_evt_write_t *p)
    {
        if (p->handle != valueHandle(TOLD) || p->len < 1 || p->len > LONGEST) return;
        const uint8_t what = p->data[0];
        Order &to = what == 0x90 ? microphone : what > 0x90 ? sound : lights;
        memcpy(to.bytes, p->data, p->len);
        to.length = p->len;
    }
    bool listened() { return getConnected() && notifyChrValueEnabled(SAYS); }
    void say(const uint8_t *bytes) { notifyChrValue(SAYS, bytes, LONGEST); }
};

/** Takes what it was told, if there is anything; how long it is. */
static int take(Order &from, uint8_t *to)
{
    target_disable_irq();
    const int n = from.length;
    memcpy(to, from.bytes, n);
    from.length = 0;
    target_enable_irq();
    return n;
}

// ---- the microphone: how loud it is, and when it gets loud or quiet, at the two levels (dB) of MakeCode ----
static const float LOUD = 85, QUIET = 65, LEAST = LEVEL_DETECTOR_SPL_8BIT_000_POINT, MOST = LEVEL_DETECTOR_SPL_8BIT_255_POINT;
static volatile bool listening = false, loud = false, quiet = false, news = false;
static volatile int level = 0;
/** Asking is what keeps the microphone on, and with it the light beside it. */
static void listen()
{
    while (true)
    {
        if (!listening) { level = 0; loud = quiet = false; uBit.sleep(50); continue; }
        const float db = uBit.audio.levelSPL->getValue(LEVEL_DETECTOR_SPL_DB);
        const int now = (int) ((db - LEAST) * 255 / (MOST - LEAST));
        level = max((int) level, min(255, max(0, now))); // the loudest since it was last said
        if (db > LOUD && !loud) { loud = true; quiet = false; news = true; }
        else if (db < QUIET && !quiet) { quiet = true; loud = false; news = true; }
        uBit.sleep(10);
    }
}

// ---- the speaker: one sound at a time ----
static const char *const SOUNDS[] = { "giggle", "happy", "hello", "mysterious", "sad", "slide", "soaring", "spring", "twinkle", "yawn" };
static uint8_t playing = 0, played = 0;
static bool begun = false;
static CODAL_TIMESTAMP since = 0, until = 0;
static void hush()
{
    if (until) { uBit.audio.virtualOutputPin.setAnalogValue(0); until = 0; }
    uBit.audio.soundExpressions.stop();
    playing = 0;
}
static void play(const uint8_t *to, int n)
{
    hush();
    if (to[0] == 0x91 && n >= 3 && to[2] < sizeof(SOUNDS) / sizeof(SOUNDS[0]))
    {
        uBit.audio.soundExpressions.playAsync(SOUNDS[to[2]]);
        playing = to[1]; begun = false; since = system_timer_current_time();
    }
    if (to[0] == 0x92 && n >= 6)
    {
        const int hertz = to[2] << 8 | to[3], ms = to[4] << 8 | to[5];
        if (!hertz || !ms) return;
        uBit.audio.virtualOutputPin.setAnalogPeriodUs(1000000 / hertz);
        uBit.audio.virtualOutputPin.setAnalogValue(512);
        until = system_timer_current_time() + ms;
    }
}
/** What is over by now. A sound begins a little after it was asked for; one that never does counts as over too, for a script waits for it. */
static void attend()
{
    const CODAL_TIMESTAMP now = system_timer_current_time();
    if (until && now >= until) { uBit.audio.virtualOutputPin.setAnalogValue(0); until = 0; }
    if (!playing) return;
    const bool heard = uBit.audio.isPlaying();
    if (heard) begun = true;
    if ((begun && !heard) || now - since > (begun ? 15000u : 500u)) { played = playing; playing = 0; news = true; }
}

// ---- the lights ----
static void show(const uint8_t *to, int n)
{
    uBit.display.stopAnimation();
    if (to[0] == 0x81 && n > 1) { uBit.display.scrollAsync(ManagedString((const char *) to + 1, n - 1), 120); return; }
    if (to[0] != 0x82 || n < 6) return;
    for (int y = 0; y < 5; y++) for (int x = 0; x < 5; x++) uBit.display.image.setPixelValue(x, y, to[1 + y] >> x & 1 ? 255 : 0);
}

// ---- how it is held ----
static CODAL_TIMESTAMP shaken = 0, thrown = 0, moved = 0;
/** So long (ms) a gesture stays what it is doing. */
static const unsigned STAYS = 200;
/** One that changes by so much (thousandths of g) from one look to the next is being moved. */
static const int MOVES = 100;
static void onShake(MicroBitEvent) { shaken = system_timer_current_time(); }
static void onFall(MicroBitEvent) { thrown = system_timer_current_time(); }
static int angle(float side, float a, float b) { return (int) roundf(atan2f(side, sqrtf(a * a + b * b)) * 1800 / 3.14159265f); }

int main()
{
    uBit.init();
    Talk &talk = *new Talk();
    uBit.messageBus.listen(DEVICE_ID_GESTURE, ACCELEROMETER_EVT_SHAKE, onShake);
    uBit.messageBus.listen(DEVICE_ID_GESTURE, ACCELEROMETER_EVT_FREEFALL, onFall);
    create_fiber(listen);

    static const uint8_t TICK[] = { 0x82, 0, 16, 8, 5, 2 };
    const ManagedString name = ManagedString(microbit_friendly_name()); // five letters, by which it is known in the list the browser shows
    Sample3D was(0, 0, 0);
    bool there = false;
    CODAL_TIMESTAMP last = 0, named = 0;
    uint8_t told[LONGEST], says[LONGEST];
    while (true)
    {
        const CODAL_TIMESTAMP now = system_timer_current_time();
        const bool here = talk.listened();
        if (here != there)
        {
            there = here;
            if (here) show(TICK, sizeof(TICK));
            else { listening = false; hush(); named = 0; take(lights, told); take(sound, told); take(microphone, told); }
        }
        if (!here)
        {
            if (!named || now - named > 5000) { named = now; uBit.display.stopAnimation(); uBit.display.scrollAsync(name, 120); }
            uBit.sleep(20);
            continue;
        }
        int n;
        if ((n = take(lights, told))) show(told, n);
        if ((n = take(microphone, told)) > 1) listening = told[1];
        if ((n = take(sound, told))) play(told, n);
        attend();
        if (news || now - last >= 30)
        {
            last = now; news = false;
            const Sample3D g = uBit.accelerometer.getSample();
            if (max(abs(g.x - was.x), max(abs(g.y - was.y), abs(g.z - was.z))) > MOVES) moved = now;
            was = g;
            const int x = angle(g.x, g.y, g.z), y = angle(g.y, g.x, g.z);
            memclr(says, sizeof(says));
            says[0] = x >> 8; says[1] = x; says[2] = y >> 8; says[3] = y;
            says[4] = uBit.buttonA.isPressed(); says[5] = uBit.buttonB.isPressed();
            says[6] = uBit.io.P0.isTouched(); says[7] = uBit.io.P1.isTouched(); says[8] = uBit.io.P2.isTouched();
            says[9] = (shaken && now - shaken < STAYS ? 1 : 0) | (thrown && now - thrown < STAYS ? 2 : 0) | (moved && now - moved < STAYS ? 4 : 0);
            says[10] = 'L'; says[11] = 'A'; says[12] = 1;
            says[13] = level; level = 0;
            says[14] = (loud ? 1 : 0) | (quiet ? 2 : 0);
            says[15] = played;
            talk.say(says);
        }
        uBit.sleep(10);
    }
}
