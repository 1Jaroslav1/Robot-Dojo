def test_basic_spec():
    close(ctc_gains(10.0, 1.0), [100.0, 20.0], 1e-9)
