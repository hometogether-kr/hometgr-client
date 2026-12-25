export async function installTestMap(p) {
  await p.addInitScript(() => {
    class LatLng {
      constructor(x, y) {
        this.getLat = () => x;
        this.getLng = () => y;
      }
    }
    class Map {
      constructor(el, opt) {
        this.el = el;
        this.o = opt;
        window.testMap = this;
      }
      getCenter() {
        return this.o.center;
      }
      getLevel() {
        return this.o.level;
      }
      setCenter(v) {
        this.o.center = v;
      }
      setLevel(v) {
        this.o.level = v;
      }
      relayout() {}
      getBounds() {
        let x = this.getCenter().getLat(),
          y = this.getCenter().getLng();
        return {
          getSouthWest: () => new LatLng(x - 0.04, y - 0.04),
          getNorthEast: () => new LatLng(x + 0.04, y + 0.04),
        };
      }
    }
    class CustomOverlay {
      constructor({ content }) {
        this.c = content;
      }
      setMap(m) {
        if (!m) this.c.remove();
        else m.el.appendChild(this.c);
      }
      setZIndex() {}
    }
    window.kakao = {
      maps: {
        Map,
        Marker: class {},
        LatLng,
        load: (f) => f(),
        CustomOverlay,
        event: { addListener: (m, n, f) => (m.idle = f), removeListener: () => {} },
        services: {
          Status: { OK: "OK" },
          Geocoder: class {
            addressSearch(name, done) {
              window.geo = name;
              let [s, ...d] = name.split(" ");
              done(
                [
                  {
                    address_type: "REGION",
                    address_name: name,
                    address: {
                      region_1depth_name: s,
                      region_2depth_name: d.join(" "),
                      region_3depth_name: "",
                    },
                    x: "127.07",
                    y: "37.625",
                  },
                ],
                "OK",
              );
            }
          },
        },
      },
    };
  });
}
