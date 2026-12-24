package app.cadence.habits;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(CadenceUpdaterPlugin.class);
        super.onCreate(savedInstanceState);

        int bgColor = Color.parseColor("#09090B");

        EdgeToEdge.enable(
            this,
            SystemBarStyle.dark(bgColor),
            SystemBarStyle.dark(bgColor)
        );

        getWindow().getDecorView().setBackgroundColor(bgColor);

        View root = findViewById(R.id.root_coordinator);
        if (root == null) {
            root = findViewById(android.R.id.content);
        }
        if (root != null) {
            root.setBackgroundColor(bgColor);
            ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
                Insets bars = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars()
                        | WindowInsetsCompat.Type.displayCutout()
                        | WindowInsetsCompat.Type.ime()
                );
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(root);
        }
    }
}
