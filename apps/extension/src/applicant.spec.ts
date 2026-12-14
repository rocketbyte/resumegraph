import { applicantFrom, locationParts } from './applicant';

describe('the details a form receives', () => {
  it.each([
    ['Austin, TX', { city: 'Austin', region: 'TX' }],
    ['Madrid, Spain', { city: 'Madrid', country: 'Spain' }],
    [
      'Toronto, ON, Canada',
      { city: 'Toronto', region: 'ON', country: 'Canada' },
    ],
    ['Remote', {}],
  ])('splits "%s" into the parts forms ask for', (location, parts) => {
    expect(locationParts(location)).toEqual(parts);
  });

  it('gives links the scheme a URL field requires', () => {
    const a = applicantFrom({
      links: [{ url: 'linkedin.com/in/ana' }, { url: 'https://ana.dev' }],
    });
    expect(a.linkedin).toBe('https://linkedin.com/in/ana');
    expect(a.website).toBe('https://ana.dev');
  });
});
