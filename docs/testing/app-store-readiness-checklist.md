# HOMIES KONNEKT — App Store & Google Play Readiness Checklist

## Google Play Store
- [ ] Prominent in-app disclosure before `ACCESS_BACKGROUND_LOCATION` prompt (`ConsentDisclosureScreen`)
- [ ] Clear foreground service notification text while background location is active
- [ ] Data Safety form accurately declares opt-in location, device ID, and encryption in transit
- [ ] In-app & web account deletion flow (`account-delete` Edge Function) verified end-to-end
- [ ] No misleading emergency-services claims in SOS copy or screenshots

## Apple App Store
- [ ] `NSLocationWhenInUseUsageDescription` and `NSLocationAlwaysAndWhenInUseUsageDescription` clear and specific
- [ ] `UIBackgroundModes` (`location`, `remote-notification`) justified by core family-safety features
- [ ] Sign in with Apple (if third-party OAuth like Google is offered)
- [ ] In-app account deletion verified on physical iOS device
- [ ] Privacy Nutrition Labels match `consent_records` and `account-export`
