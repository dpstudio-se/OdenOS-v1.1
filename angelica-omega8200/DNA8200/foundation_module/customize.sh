#!/system/bin/sh
# Angelica Foundation Ω8200 – customize.sh
# KernelSU-Next module installer

SKIPUNZIP=1

ui_print "- Installing Angelica Foundation Ω8200"
ui_print "- Valve: Ψ 7.834 Hz"
ui_print "- Pillars: TF1766 TF1:1 + RF1772 RF1:1"

# Create service directory
mkdir -p $MODPATH/system/bin
mkdir -p $MODPATH/service

# Copy service script
cp -f $MODPATH/service/foundation_service.sh $MODPATH/system/bin/angelica_foundation 2>/dev/null || true
chmod 755 $MODPATH/system/bin/angelica_foundation 2>/dev/null || true

# Set permissions
set_perm_recursive $MODPATH 0 0 0755 0644

ui_print "- Foundation module ready"
ui_print "- Reboot to start the cycle"
