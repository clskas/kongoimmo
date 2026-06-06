import 'package:flutter_test/flutter_test.dart';
import 'package:kongoimmo/main.dart';
import 'package:kongoimmo/models/property.dart';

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

  testWidgets('KongoImmoApp shows splash screen', (WidgetTester tester) async {
    await tester.pumpWidget(const KongoImmoApp());
    expect(find.text('KongoImmo'), findsOneWidget);
  });
}
