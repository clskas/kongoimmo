import 'package:flutter_test/flutter_test.dart';
import 'package:kongoimmo/models/property.dart';
import 'package:kongoimmo/utils/format.dart';

void main() {
  test('Property.fromJson parses string numerics from API', () {
    final property = Property.fromJson({
      'id': 'abc-123',
      'title': 'Appartement Gombe',
      'propertyType': 'apartment',
      'listingType': 'rent',
      'commune': 'Gombe',
      'lat': '-4.321',
      'lng': '15.312',
      'bedrooms': '3',
      'bathrooms': '2',
      'areaSqm': '120.5',
      'priceUsd': '850',
      'priceCdf': '2380000.50',
      'amenities': ['parking'],
      'verificationBadge': 'certified',
      'emoji': '🏢',
      'viewCount': '42',
      'owner': {
        'id': 'user-1',
        'name': 'Jean',
        'initials': 'JK',
        'rating': '4.8',
      },
    });

    expect(property.lat, -4.321);
    expect(property.lng, 15.312);
    expect(property.bedrooms, 3);
    expect(property.bathrooms, 2);
    expect(property.areaSqm, 120.5);
    expect(property.priceUsd, 850);
    expect(property.priceCdf, 2380000.50);
    expect(property.viewCount, 42);
    expect(property.owner?.rating, 4.8);
  });

  test('usdToCdf utilise le prix CDF fourni en priorité', () {
    expect(usdToCdf(100, priceCdf: 280000), 280000);
    expect(usdToCdf(100, rate: 2800), 280000);
  });

  test('formatUsd et formatCdf produisent une devise lisible', () {
    expect(formatUsd(850), contains('850'));
    expect(formatCdf(2380000), isNotEmpty);
  });
}
