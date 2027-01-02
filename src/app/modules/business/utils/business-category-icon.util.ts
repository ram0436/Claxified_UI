/** Material icon for a business category name, matched on its keywords. */
export function businessCategoryIcon(categoryName: string): string {
  if (!categoryName) return 'category';
  const key = categoryName.toLowerCase();

  // Before the generic checks: "transportation" contains "sport".
  if (key.includes('logistics') || key.includes('transport'))
    return 'local_shipping';
  if (key.includes('manufactur')) return 'factory';
  if (key.includes('industrial')) return 'precision_manufacturing';
  if (key.includes('construction')) return 'engineering';
  if (key.includes('home improvement')) return 'home_repair_service';
  if (key.includes('furniture')) return 'chair';
  if (key.includes('mobile phone')) return 'smartphone';
  if (key.includes('computer')) return 'computer';
  if (key.includes('home appliance')) return 'kitchen';
  if (key.includes('grocery')) return 'local_grocery_store';
  if (key.includes('agricultur')) return 'agriculture';
  if (key.includes('professional')) return 'work_outline';
  if (key.includes('business service')) return 'business_center';

  if (key.includes('real estate') || key.includes('property'))
    return 'apartment';
  if (
    key.includes('home service') ||
    key.includes('repair') ||
    key.includes('maintenance') ||
    key.includes('plumb') ||
    key.includes('electric') ||
    key.includes('carpenter')
  )
    return 'handyman';
  if (
    key.includes('education') ||
    key.includes('school') ||
    key.includes('college') ||
    key.includes('coaching') ||
    key.includes('tutor') ||
    key.includes('class')
  )
    return 'school';
  if (
    key.includes('health') ||
    key.includes('care') ||
    key.includes('hospital') ||
    key.includes('clinic') ||
    key.includes('doctor') ||
    key.includes('medical')
  )
    return 'health_and_safety';
  if (
    key.includes('automotive') ||
    key.includes('car') ||
    key.includes('vehicle') ||
    key.includes('auto') ||
    key.includes('bike') ||
    key.includes('garage')
  )
    return 'directions_car';
  if (
    key.includes('electronic') ||
    key.includes('gadget') ||
    key.includes('mobile') ||
    key.includes('computer') ||
    key.includes('appliance')
  )
    return 'devices_other';
  if (
    key.includes('beauty') ||
    key.includes('wellness') ||
    key.includes('spa') ||
    key.includes('salon') ||
    key.includes('parlour') ||
    key.includes('parlor')
  )
    return 'spa';
  if (
    key.includes('food') ||
    key.includes('restaurant') ||
    key.includes('cafe') ||
    key.includes('bakery') ||
    key.includes('catering') ||
    key.includes('hotel')
  )
    return 'restaurant';
  if (key.includes('music') || key.includes('dj') || key.includes('band'))
    return 'music_note';
  if (
    key.includes('fitness') ||
    key.includes('gym') ||
    key.includes('yoga') ||
    key.includes('sport')
  )
    return 'fitness_center';
  if (
    key.includes('photograph') ||
    key.includes('photo') ||
    key.includes('video') ||
    key.includes('studio')
  )
    return 'photo_camera';
  if (
    key.includes('legal') ||
    key.includes('law') ||
    key.includes('advocate') ||
    key.includes('court')
  )
    return 'gavel';
  if (
    key.includes('finance') ||
    key.includes('account') ||
    key.includes('insurance') ||
    key.includes('bank') ||
    key.includes('tax')
  )
    return 'account_balance';
  if (
    key.includes('software') ||
    key.includes('it ') ||
    key.includes('tech') ||
    key.includes('web') ||
    key.includes('app')
  )
    return 'computer';
  if (key.includes('travel') || key.includes('tour') || key.includes('trip'))
    return 'flight';
  if (key.includes('security') || key.includes('guard')) return 'security';
  if (key.includes('clean') || key.includes('housekeeping'))
    return 'cleaning_services';
  if (
    key.includes('market') ||
    key.includes('advertis') ||
    key.includes('brand')
  )
    return 'campaign';
  if (
    key.includes('event') ||
    key.includes('wedding') ||
    key.includes('party')
  )
    return 'celebration';
  if (key.includes('pet') || key.includes('vet') || key.includes('animal'))
    return 'pets';
  if (
    key.includes('fashion') ||
    key.includes('cloth') ||
    key.includes('tailor') ||
    key.includes('boutique')
  )
    return 'checkroom';

  return 'category';
}
