## UniFi Presence

Shows at a glance which key people are on site: each person gets a button with their photo that turns **green when their phone is on your UniFi network** and **red when it is not**. Grey means the module cannot reach the UniFi console.

### 1. Connect to the UniFi console

**API key (recommended, UniFi Network 9.0 or later)**

1. Open UniFi Network on the Dream Machine.
2. Click **Integrations** at the bottom of the left sidebar (on older versions: Settings > Control Plane > Integrations) and create an API key. Copy it (it is only shown once).
3. In this connection, set **Console address** to the Dream Machine's IP (often `192.168.1.1`), choose **API key**, and paste the key.

**Username and password (older Network versions)**

Create a local admin on the console (**UniFi OS > Admins & Users**, "Restrict to local access only"), with a View Only role for Network. UI.com accounts with two-factor sign-in will not work here.

Leave **Site name** as `default` unless your console manages several sites.

### 2. Add your people

Set **Number of people**, save, then fill in a name and devices for each person. Devices is a comma-separated list of:

- **MAC addresses**, e.g. `a2:4f:19:0c:77:e1` (any format works: dashes, colons, upper or lower case), and/or
- **client names** as UniFi shows them, e.g. `Pastor-iPhone`. For unnamed devices UniFi adds the end of the MAC (`Pastor-iPhone 1b:fc`); you can leave that part off.

You can list several devices per person (phone, watch, iPad). They count as on site if any one is connected.

**Finding the right MAC address:** iPhones and Android phones use a *private* Wi-Fi address that is different for each network, so the MAC on the phone's label or in Settings > General > About is **not** the one to use. Either:

- look the person up in UniFi Network > **Client Devices** while they are on site, or
- press a button running the **Log connected devices** action, then open this connection's log in Companion.

On iPhone, make sure **Settings > Wi-Fi > (your network) > Private Wi-Fi Address** is set to **Fixed** or **Off**, not **Rotating**, otherwise the address changes every couple of weeks and the button stops matching. On Android, use "Use device MAC" or the default per-network randomized MAC (not "non-persistent").

Tip: in UniFi, give each person's phone an alias (e.g. `Pastor Dave iPhone`) and use the MAC here. The alias makes it easy to spot in the device log.

### 3. Add the buttons

Open **Presets > UniFi Presence**. There are two styles for each person:

- **Staff: colored background**: red / green background with the name at the bottom. Add the photo in the button editor (**PNG** image). Use a photo with a transparent background (or a round crop) so the color shows around the face.
- **Staff: colored frame around photo**: draws a thick green / red frame on top of the button. Use this with an ordinary square photo that covers the whole button. Frame thickness and colors can be changed on the feedback.

Photos: a square PNG of about 72x72 pixels (or larger) works best. Pressing a person's button checks the network immediately.

**Summary** presets (pressing any of them checks the network immediately):

- **Green if anyone is there**: "ON SITE 2 / 4", green when at least one person is on site, red when nobody is.
- **Green only if everyone is there**: red when nobody, amber when some, green when all are on site.
- **Names of people on site**: lists who is there (best with two or three short names).

All summary buttons turn grey when the UniFi console cannot be reached. The colors come from the **How many people are on site** feedback (anyone / everyone / nobody / at least N), which you can add to any button.

### Timing

- **Check every**: how often the module asks the console for connected devices (default 15 s).
- **Show off site after not seen for**: phones drop off Wi-Fi briefly while asleep. Someone only turns red after none of their devices has been seen for this long (default 10 minutes). When Companion first starts, anyone not currently connected shows red straight away.

### Variables

For each person *N* (their position in the list): `pN_name`, `pN_status` (On site / Off site / Unknown), `pN_onsite` (true / false), `pN_last_seen` (time), `pN_device` (device last seen). Overall: `onsite_count`, `offsite_count`, `people_count`, `onsite_names`, `last_check`.

### Feedbacks

Person is on site, Person is off site, Person status unknown, Colored frame around photo, How many people are on site, UniFi console reachable.

### Actions

Check now; Log connected devices (to find MAC addresses).

### Privacy

The module only reads the list of connected devices; it changes nothing on the network. Let the people being tracked know their phone's presence on the network is shown on the Stream Deck.
