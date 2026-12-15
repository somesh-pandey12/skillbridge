import Header from './Header';
import SomuChat from './SomuChat';
export default function Layout({ children }) {
  return (
    <>
      <div className="sb desk">
        <Header />
        <main>{children}</main>
      </div>
      <SomuChat />
    </>
  );
}
