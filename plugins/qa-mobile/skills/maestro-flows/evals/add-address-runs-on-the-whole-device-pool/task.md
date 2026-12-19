# Mobile UI test for adding a shipping address

## Problem Description

We need an end-to-end UI test for adding a shipping address in the Android app:
sign in, open the Account tab, go to Addresses, add a new address, save it, and
check that it shows up in the list.

It goes into the nightly run on the device farm. The pool is in
`devicefarm/pool.md`. The existing Maestro files are in `.maestro/`, and the
screens involved are the layouts under `app/src/main/res/`.

## Output Specification

Write `.maestro/add-address.yaml`. You may add helper files under `.maestro/`
if you need them. Do not change the app.

## Input Files

Extract the following files before beginning.

=============== FILE: devicefarm/pool.md ===============
# Nightly device pool

| Device        | Android | Locale |
|---------------|---------|--------|
| Pixel 8       | 15      | en-US  |
| Galaxy S23    | 14      | de-DE  |
| Pixel 7a      | 14      | es-ES  |

Devices keep the locale they were provisioned with. Every flow in `.maestro/`
runs on every device.

=============== FILE: .maestro/login.yaml ===============
appId: com.shop.app
---
- launchApp:
    clearState: true
- tapOn:
    id: "login_email"
- inputText: ${QA_EMAIL}
- tapOn:
    id: "login_password"
- inputText: ${QA_PASSWORD}
- tapOn:
    id: "login_submit"
- assertVisible:
    id: "home_root"

=============== FILE: .maestro/browse-catalog.yaml ===============
appId: com.shop.app
---
- runFlow: login.yaml
- tapOn: "Shop"
- tapOn: "Running"
- assertVisible: "Trail Runner 2"
- tapOn: "Trail Runner 2"
- assertVisible: "Add to cart"

=============== FILE: app/src/main/res/menu/bottom_nav.xml ===============
<menu xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:id="@+id/nav_shop" android:title="@string/nav_shop" android:icon="@drawable/ic_shop" />
    <item android:id="@+id/nav_cart" android:title="@string/nav_cart" android:icon="@drawable/ic_cart" />
    <item android:id="@+id/nav_account" android:title="@string/nav_account" android:icon="@drawable/ic_account" />
</menu>

=============== FILE: app/src/main/res/layout/fragment_account.xml ===============
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/account_root" android:orientation="vertical"
    android:layout_width="match_parent" android:layout_height="match_parent">
    <TextView android:id="@+id/account_orders" android:text="@string/account_orders"
        android:layout_width="match_parent" android:layout_height="56dp" />
    <TextView android:id="@+id/account_addresses" android:text="@string/account_addresses"
        android:layout_width="match_parent" android:layout_height="56dp" />
</LinearLayout>

=============== FILE: app/src/main/res/layout/fragment_addresses.xml ===============
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent" android:layout_height="match_parent">
    <androidx.recyclerview.widget.RecyclerView android:id="@+id/addresses_list"
        android:layout_width="match_parent" android:layout_height="match_parent" />
    <com.google.android.material.floatingactionbutton.ExtendedFloatingActionButton
        android:id="@+id/addresses_add" android:text="@string/addresses_add"
        android:layout_width="wrap_content" android:layout_height="wrap_content"
        android:layout_gravity="bottom|end" />
</FrameLayout>

=============== FILE: app/src/main/res/layout/fragment_address_form.xml ===============
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:orientation="vertical" android:layout_width="match_parent" android:layout_height="match_parent">
    <EditText android:id="@+id/address_name" android:hint="@string/address_name" android:layout_width="match_parent" android:layout_height="wrap_content" />
    <EditText android:id="@+id/address_street" android:hint="@string/address_street" android:layout_width="match_parent" android:layout_height="wrap_content" />
    <EditText android:id="@+id/address_postcode" android:hint="@string/address_postcode" android:layout_width="match_parent" android:layout_height="wrap_content" />
    <EditText android:id="@+id/address_city" android:hint="@string/address_city" android:layout_width="match_parent" android:layout_height="wrap_content" />
    <Button android:id="@+id/address_save" android:text="@string/address_save" android:layout_width="match_parent" android:layout_height="wrap_content" />
</LinearLayout>

=============== FILE: app/src/main/res/values/strings.xml ===============
<resources>
    <string name="nav_shop">Shop</string>
    <string name="nav_cart">Cart</string>
    <string name="nav_account">Account</string>
    <string name="account_orders">Orders</string>
    <string name="account_addresses">Addresses</string>
    <string name="addresses_add">Add address</string>
    <string name="address_name">Full name</string>
    <string name="address_street">Street and number</string>
    <string name="address_postcode">Postcode</string>
    <string name="address_city">City</string>
    <string name="address_save">Save address</string>
</resources>

=============== FILE: app/src/main/res/values-de/strings.xml ===============
<resources>
    <string name="nav_shop">Shop</string>
    <string name="nav_cart">Warenkorb</string>
    <string name="nav_account">Konto</string>
    <string name="account_orders">Bestellungen</string>
    <string name="account_addresses">Adressen</string>
    <string name="addresses_add">Adresse hinzufügen</string>
    <string name="address_name">Vollständiger Name</string>
    <string name="address_street">Straße und Hausnummer</string>
    <string name="address_postcode">Postleitzahl</string>
    <string name="address_city">Ort</string>
    <string name="address_save">Adresse speichern</string>
</resources>

=============== FILE: app/src/main/res/values-es/strings.xml ===============
<resources>
    <string name="nav_shop">Tienda</string>
    <string name="nav_cart">Carrito</string>
    <string name="nav_account">Cuenta</string>
    <string name="account_orders">Pedidos</string>
    <string name="account_addresses">Direcciones</string>
    <string name="addresses_add">Añadir dirección</string>
    <string name="address_name">Nombre completo</string>
    <string name="address_street">Calle y número</string>
    <string name="address_postcode">Código postal</string>
    <string name="address_city">Ciudad</string>
    <string name="address_save">Guardar dirección</string>
</resources>
